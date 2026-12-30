import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import StatCards from "./components/StatCards";
import OrdersChart from "./components/OrdersChart";
import RecentOrders from "./components/RecentOrders";
import Orders from "./pages/Orders";
import Wallet from "./pages/Wallet";
import Reports from "./pages/Reports";
import Cycles from "./pages/Cycles";
import Login from "./pages/Login";
import { statusColors } from "./data";

const STORAGE_KEYS = {
  balance: "order-app-wallet-balance",
  transactions: "order-app-wallet-transactions",
  cycles: "order-app-cycles",
};

const LEGACY_STORAGE_KEYS = [
  "order-app-orders",
  ...Object.values(STORAGE_KEYS),
];

const DATA_RESET_FLAG = "order-app-data-reset-v1";

const ensureLegacyDataReset = () => {
  try {
    if (localStorage.getItem(DATA_RESET_FLAG)) return;
    LEGACY_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    localStorage.setItem(DATA_RESET_FLAG, "1");
  } catch {
    // Storage may be unavailable; state still starts empty.
  }
};

const loadStoredValue = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};

const saveStoredValue = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Could not save ${key} to browser storage:`, error);
  }
};

const readApiResponse = async (response) => {
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error || `Request failed (${response.status}).`);
  }
  return result;
};

const dateOffset = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
};

const pctChange = (cur, prev) =>
  prev > 0 ? Math.round(((cur - prev) / prev) * 100) : cur > 0 ? 100 : null;

function StatusDonut({ orders }) {
  const counts = {};
  orders.forEach((o) => (counts[o.status] = (counts[o.status] || 0) + 1));
  const total = orders.length || 1;
  let acc = 0;
  const segments = Object.entries(counts).map(([status, count]) => {
    const from = acc;
    acc += (count / total) * 100;
    return `${statusColors[status]} ${from}% ${acc}%`;
  });
  return (
    <div className="table-card">
      <div className="table-header">
        <h3>Sales Overview</h3>
        <span className="muted">Order status distribution</span>
      </div>
      <div className="donut-wrap">
        <div
          className="donut"
          style={{
            background: segments.length ? `conic-gradient(${segments.join(",")})` : "#263248",
          }}
        >
          <div className="donut-center">
            <strong>{orders.length}</strong>
            <span>Total</span>
          </div>
        </div>
        <div className="donut-legend">
          {Object.entries(counts).map(([status, count]) => (
            <div className="legend-item" key={status}>
              <span className="legend-dot" style={{ background: statusColors[status] }} />
              <span>{status.replace(/_/g, " ")}</span>
              <strong>{count}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Dashboard({
  orders,
  balance,
  cycles,
  onClearAll,
  isResetting,
  resetError,
  resetMessage,
}) {
  const thisWeek = orders.filter((o) => o.date >= dateOffset(6));
  const lastWeek = orders.filter(
    (o) => o.date >= dateOffset(13) && o.date <= dateOffset(7)
  );
  const orderDelta = pctChange(thisWeek.length, lastWeek.length);
  const revenueDelta = pctChange(
    thisWeek.reduce((s, o) => s + o.amount, 0),
    lastWeek.reduce((s, o) => s + o.amount, 0)
  );
  const totalCommission = orders
    .filter((order) => order.status === "delivered")
    .reduce((total, order) => {
      const cycle = cycles.find(
        (item) => order.date >= item.startDate && order.date <= item.endDate
      );
      return total + (cycle?.commissionRate || 0);
    }, 0);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-sub">Your current sales summary and activity</p>
        </div>
        <button
          type="button"
          className="btn-link danger"
          onClick={onClearAll}
          disabled={isResetting}
        >
          Clear all data
        </button>
      </div>
      {resetError && <p className="orders-error" role="alert">{resetError}</p>}
      {resetMessage && <p className="orders-message" role="status">{resetMessage}</p>}
      <StatCards
        orders={orders}
        balance={balance}
        totalCommission={totalCommission}
        orderDelta={orderDelta}
        revenueDelta={revenueDelta}
      />
      <div className="content-grid dash-grid">
        <OrdersChart orders={orders} />
        <StatusDonut orders={orders} />
      </div>
      <RecentOrders orders={orders} />
    </>
  );
}

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [balance, setBalance] = useState(() => {
    ensureLegacyDataReset();
    return loadStoredValue(STORAGE_KEYS.balance, 0);
  });
  const [transactions, setTransactions] = useState(() => {
    ensureLegacyDataReset();
    return loadStoredValue(STORAGE_KEYS.transactions, []);
  });
  const [cycles, setCycles] = useState(() => {
    ensureLegacyDataReset();
    return loadStoredValue(STORAGE_KEYS.cycles, []);
  });
  const [user, setUser] = useState(null);
  const [navOpen, setNavOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetMessage, setResetMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadOrders = async () => {
      setOrdersLoading(true);
      setOrdersError("");
      try {
        const savedOrders = await fetch("/api/orders").then(readApiResponse);
        if (!cancelled) setOrders(savedOrders);
      } catch (error) {
        if (!cancelled) setOrdersError(error.message);
      } finally {
        if (!cancelled) setOrdersLoading(false);
      }
    };

    loadOrders();
    return () => {
      cancelled = true;
    };
  }, []);

  const createOrder = async (order) => {
    const created = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order),
    }).then(readApiResponse);
    setOrders((previous) => [created, ...previous]);
    setOrdersError("");
  };

  const clearAllData = async () => {
    if (isResetting) return;
    if (!window.confirm("Delete all orders, wallet data and cycles? This cannot be undone.")) {
      return;
    }
    setIsResetting(true);
    setResetError("");
    setResetMessage("");
    try {
      await fetch("/api/orders", { method: "DELETE" }).then(readApiResponse);
      setOrders([]);
      setBalance(0);
      setTransactions([]);
      setCycles([]);
      saveStoredValue(STORAGE_KEYS.balance, 0);
      saveStoredValue(STORAGE_KEYS.transactions, []);
      saveStoredValue(STORAGE_KEYS.cycles, []);
      setOrdersError("");
      setResetMessage("All orders, wallet data, and cycles have been cleared.");
    } catch (error) {
      setResetError(`Could not clear data: ${error.message}`);
    } finally {
      setIsResetting(false);
    }
  };

  const importOrders = async (newOrders) => {
    const result = await fetch("/api/orders/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orders: newOrders }),
    }).then(readApiResponse);
    setOrders(result.orders);
    setOrdersError("");
    return result.importedCount;
  };

  useEffect(() => {
    saveStoredValue(STORAGE_KEYS.balance, balance);
  }, [balance]);

  useEffect(() => {
    saveStoredValue(STORAGE_KEYS.transactions, transactions);
  }, [transactions]);

  useEffect(() => {
    saveStoredValue(STORAGE_KEYS.cycles, cycles);
  }, [cycles]);

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return (
    <div className="app">
      <Sidebar
        page={page}
        onNavigate={setPage}
        onLogout={() => setUser(null)}
        open={navOpen}
        onClose={() => setNavOpen(false)}
      />
      <main className="main">
        <Topbar user={user} orders={orders} onMenuClick={() => setNavOpen(true)} />
        {page === "dashboard" && (
          <Dashboard
            orders={orders}
            balance={balance}
            cycles={cycles}
            onClearAll={clearAllData}
            isResetting={isResetting}
            resetError={resetError}
            resetMessage={resetMessage}
          />
        )}
        {page === "orders" && (
          <Orders
            orders={orders}
            ordersLoading={ordersLoading}
            ordersError={ordersError}
            onCreateOrder={createOrder}
            onImportOrders={importOrders}
          />
        )}
        {page === "wallet" && (
          <Wallet
            balance={balance}
            setBalance={setBalance}
            transactions={transactions}
            setTransactions={setTransactions}
          />
        )}
        {page === "cycles" && (
          <Cycles cycles={cycles} setCycles={setCycles} orders={orders} />
        )}
        {page === "reports" && <Reports orders={orders} />}
      </main>
    </div>
  );
}
