import "dotenv/config";
import express from "express";
import { MongoClient } from "mongodb";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT || 3001);
const mongoUri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB || "my_order_manager";
const adminId = process.env.ADMIN_ID;
const adminPassword = process.env.ADMIN_PASSWORD;
const orderStatuses = new Set(["pending", "delivered", "cancelled"]);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, "..", "dist");

app.use(express.json({ limit: "15mb" }));

app.post("/api/login", (request, response) => {
  const { id, password } = request.body || {};
  if (!adminId || !adminPassword) {
    response.status(503).json({ error: "Login is not configured on the server." });
    return;
  }
  if (String(id || "").trim() !== adminId || String(password || "") !== adminPassword) {
    response.status(401).json({ error: "Invalid ID or password. Please try again." });
    return;
  }
  response.json({ name: "Admin User", email: "admin@company.com" });
});

let ordersCollection;
let database;
let connectionPromise;

const asyncRoute = (handler) => (request, response, next) =>
  Promise.resolve(handler(request, response, next)).catch(next);

const requireDatabase = (request, response, next) => {
  connectDatabase()
    .then(() => next())
    .catch((error) => {
      console.error("MongoDB is unavailable:", error.message);
      response.status(503).json({ error: error.message });
    });
};

const connectDatabase = () => {
  if (ordersCollection) return Promise.resolve();
  if (!mongoUri) {
    return Promise.reject(
      new Error("MongoDB is not configured. Copy .env.example to .env and set MONGODB_URI.")
    );
  }
  if (!connectionPromise) {
    const client = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 5000 });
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

app.get("/api/orders", requireDatabase, asyncRoute(async (request, response) => {
  response.json(await listOrders());
}));

app.post("/api/orders/import", requireDatabase, asyncRoute(async (request, response) => {
  const source = request.body?.orders;
  if (!Array.isArray(source)) {
    response.status(400).json({ error: "Orders must be provided as an array." });
    return;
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

  response.json({
    importedCount,
    orders: await listOrders(),
  });
}));

app.delete("/api/orders", requireDatabase, asyncRoute(async (request, response) => {
  await Promise.all([
    ordersCollection.deleteMany({}),
    database.collection("counters").deleteMany({ _id: "orders" }),
  ]);
  response.json({ cleared: true });
}));

app.post("/api/orders", requireDatabase, asyncRoute(async (request, response) => {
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
  const order = normalizeOrder(request.body, id);
  await ordersCollection.insertOne(order);
  response.status(201).json(toClientOrder(order));
}));

app.use(express.static(distDir));
app.get("/{*splat}", (_request, response) => {
  response.sendFile(path.join(distDir, "index.html"));
});

app.use((error, request, response, _next) => {
  console.error("Orders API request failed:", error);
  response.status(error.status || 500).json({
    error: error.status ? error.message : "The server could not complete the request.",
  });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Orders API listening at http://0.0.0.0:${port}`);
});
