import "dotenv/config";
import { MongoClient } from "mongodb";

const mongoUri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB || "my_order_manager";
const adminId = process.env.ADMIN_ID;
const adminPassword = process.env.ADMIN_PASSWORD;
const orderStatuses = new Set(["pending", "delivered", "cancelled"]);

let ordersCollection;
let database;
let connectionPromise;

const connectDatabase = () => {
  if (ordersCollection) return Promise.resolve();
  if (!mongoUri) {
    return Promise.reject(
      new Error("MongoDB is not configured. Copy .env.example to .env and set MONGODB_URI.")
    );
  }
  if (!connectionPromise) {
    const client = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 20000 });
    connectionPromise = client
      .connect()
      .then(() => {
        database = client.db(databaseName);
        ordersCollection = database.collection("orders");
        console.log(`Connected to MongoDB database "${databaseName}".`);
      })
      .catch(async (error) => {
        await client.close().catch(() => {});
        throw new Error("Could not connect to MongoDB. Check MONGODB_URI and database access.", {
          cause: error,
        });
      })
      .finally(() => {
        connectionPromise = null;
      });
  }
  return connectionPromise;
};

const normalizeOrder = (input, id) => {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    const error = new Error("Each order must be an object.");
    error.status = 400;
    throw error;
  }

  const customer = String(input.customer || "").trim();
  const platform = String(input.platform || "").trim();
  const details = String(input.details || "").trim();
  const date = String(input.date || "").slice(0, 10);
  const amount = Number(input.amount);
  const status = String(input.status || "pending");

  if (!customer || !platform || !details || !Number.isFinite(amount) || amount < 0) {
    const error = new Error("Customer, platform, product, and a valid amount are required.");
    error.status = 400;
    throw error;
  }
  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    const error = new Error("Order date must be a valid YYYY-MM-DD date.");
    error.status = 400;
    throw error;
  }
  if (!orderStatuses.has(status)) {
    const error = new Error("Order status is invalid.");
    error.status = 400;
    throw error;
  }

  return {
    _id: id,
    customer,
    phone: String(input.phone || "").trim(),
    platform,
    details,
    amount,
    date,
    status,
    bidderName: String(input.bidderName || "").trim(),
    items: Number(input.items) || details.split(",").filter(Boolean).length || 1,
    screenshots: Array.isArray(input.screenshots) ? input.screenshots : [],
  };
};

const toClientOrder = ({ _id, ...order }) => ({ ...order, id: _id });

const listOrders = async () =>
  (await ordersCollection.find({}).sort({ date: -1, _id: -1 }).toArray()).map(toClientOrder);

const requireDatabase = async () => {
  try {
    await connectDatabase();
  } catch (error) {
    console.error("MongoDB is unavailable:", error.message, error.cause?.message || "");
    const apiError = new Error(error.message);
    apiError.status = 503;
    throw apiError;
  }
};

const routes = {
  "POST /api/login": (body) => {
    const { id, password } = body || {};
    if (!adminId || !adminPassword) {
      return { status: 503, body: { error: "Login is not configured on the server." } };
    }
    if (String(id || "").trim() !== adminId || String(password || "") !== adminPassword) {
      return { status: 401, body: { error: "Invalid ID or password. Please try again." } };
    }
    return { status: 200, body: { name: "Admin User", email: "admin@company.com" } };
  },

  "GET /api/orders": async () => {
    await requireDatabase();
    return { status: 200, body: await listOrders() };
  },

  "DELETE /api/orders": async () => {
    await requireDatabase();
    await Promise.all([
      ordersCollection.deleteMany({}),
      database.collection("counters").deleteMany({ _id: "orders" }),
    ]);
    return { status: 200, body: { cleared: true } };
  },

  "POST /api/orders": async (body) => {
    await requireDatabase();
    const currentIds = await ordersCollection
      .find({ _id: /^ORD-\d+$/ }, { projection: { _id: 1 } })
      .toArray();
    const maxExisting = currentIds.reduce(
      (maximum, order) => Math.max(maximum, Number(order._id.slice(4)) || 0),
      1000
    );
    const counters = database.collection("counters");
    await counters.updateOne(
      { _id: "orders" },
      { $max: { value: maxExisting } },
      { upsert: true }
    );
    const counter = await counters.findOneAndUpdate(
      { _id: "orders" },
      { $inc: { value: 1 } },
      { returnDocument: "after", includeResultMetadata: false }
    );

    const id = `ORD-${counter.value}`;
    const order = normalizeOrder(body, id);
    await ordersCollection.insertOne(order);
    return { status: 201, body: toClientOrder(order) };
  },

  "POST /api/orders/import": async (body) => {
    await requireDatabase();
    const source = body?.orders;
    if (!Array.isArray(source)) {
      return { status: 400, body: { error: "Orders must be provided as an array." } };
    }

    const unique = new Map();
    for (const input of source) {
      const id = String(input?.id || "").trim();
      if (!id) {
        const error = new Error("Every imported order must have an order ID.");
        error.status = 400;
        throw error;
      }
      if (!unique.has(id)) unique.set(id, normalizeOrder(input, id));
    }

    const documents = [...unique.values()];
    let importedCount = 0;
    if (documents.length) {
      const result = await ordersCollection.bulkWrite(
        documents.map((order) => ({
          updateOne: {
            filter: { _id: order._id },
            update: { $setOnInsert: order },
            upsert: true,
          },
        })),
        { ordered: false }
      );
      importedCount = result.upsertedCount;
    }

    return {
      status: 200,
      body: {
        importedCount,
        orders: await listOrders(),
      },
    };
  },
};

export const handleApi = async (method, pathname, body) => {
  const route = routes[`${method} ${pathname}`];
  if (!route) {
    return { status: 404, body: { error: "Not found." } };
  }
  try {
    return await route(body);
  } catch (error) {
    console.error("Orders API request failed:", error);
    return {
      status: error.status || 500,
      body: {
        error: error.status ? error.message : "The server could not complete the request.",
      },
    };
  }
};
