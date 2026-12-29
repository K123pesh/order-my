import { useState } from "react";
import { statusColors } from "../data";

const currency = (n) =>
  n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

const COMMISSION_RATE = 0.05;

const periods = [
  { value: "daily", label: "Today", days: 1 },
  { value: "weekly", label: "This Week", days: 7 },
  { value: "monthly", label: "This Month", days: 30 },
];

const dateOffset = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
};

const inRange = (date, from, to) => date >= from && date <= to;

const bucketize = (orders, days) => {
  const buckets = [];
  const count = days <= 7 ? days : Math.ceil(days / 7);
  const span = Math.ceil(days / count);
  for (let i = count - 1; i >= 0; i--) {
    const to = dateOffset(i * span);
    const from = dateOffset(i * span + span - 1);
    const bucketOrders = orders.filter((o) => inRange(o.date, from, to));
    buckets.push({
      label: days <= 7 ? to.slice(5) : `${from.slice(5)} – ${to.slice(5)}`,
      revenue: bucketOrders.reduce((s, o) => s + o.amount, 0),
      orders: bucketOrders.length,
    });
  }
  return buckets;
};

const Delta = ({ value }) => {
  if (value === null) return null;
  const up = value >= 0;
  return (
    <span className={`delta ${up ? "up" : "down"}`}>
      {up ? "▲" : "▼"} {Math.abs(value)}%
    </span>
  );
};

export default function Reports({ orders }) {
  const [period, setPeriod] = useState("monthly");
  const days = periods.find((p) => p.value === period).days;
  const from = dateOffset(days - 1);
  const to = dateOffset(0);
  const prevFrom = dateOffset(days * 2 - 1);
  const prevTo = dateOffset(days);

  const filtered = orders.filter((o) => inRange(o.date, from, to));
  const prevFiltered = orders.filter((o) => inRange(o.date, prevFrom, prevTo));

  const revenue = filtered.reduce((s, o) => s + o.amount, 0);
  const prevRevenue = prevFiltered.reduce((s, o) => s + o.amount, 0);
  const delivered = filtered.filter((o) => o.status === "delivered");
  const commission = delivered.reduce((s, o) => s + o.amount * COMMISSION_RATE, 0);
  const avgOrder = filtered.length ? revenue / filtered.length : 0;

  const pctChange = (cur, prev) =>
    prev > 0 ? Math.round(((cur - prev) / prev) * 100) : cur > 0 ? 100 : null;

  const buckets = bucketize(filtered, days);
  const maxRevenue = Math.max(...buckets.map((b) => b.revenue), 1);
  const periodLabel = periods.find((p) => p.value === period).label;
  const prevLabel = period === "daily" ? "Yesterday" : `Previous ${days} days`;

  const exportCSV = () => {
    const header = "Order ID,Customer,Platform,Details,Amount,Date,Status\n";
    const rows = filtered
      .map((o) =>
        [o.id, o.customer, o.platform, `"${o.details.replace(/"/g, '""')}"`, o.amount, o.date, o.status].join(",")
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders-report-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="report-print">
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <p className="page-sub">Your sales summary and activity</p>
        </div>
        <div className="report-actions no-print">
          <button className="btn-secondary" onClick={exportCSV}>
            Export Excel
          </button>
          <button className="btn-secondary" onClick={() => window.print()}>
            Export PDF
          </button>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: "#3b82f61a" }}>📦</div>
          <div className="stat-body">
            <span className="stat-value">{filtered.length.toLocaleString()}</span>
            <span className="stat-label">Total Orders</span>
            <span className="stat-compare">
              {prevLabel}: {prevFiltered.length} <Delta value={pctChange(filtered.length, prevFiltered.length)} />
            </span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: "#f59e0b1a" }}>💰</div>
          <div className="stat-body">
            <span className="stat-value">{currency(revenue)}</span>
            <span className="stat-label">Total Revenue</span>
            <span className="stat-compare">
              {prevLabel}: {currency(prevRevenue)} <Delta value={pctChange(revenue, prevRevenue)} />
            </span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: "#22c55e1a" }}>💵</div>
          <div className="stat-body">
            <span className="stat-value">{currency(commission)}</span>
            <span className="stat-label">Total Commission (5%)</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: "#a855f71a" }}>🧮</div>
          <div className="stat-body">
            <span className="stat-value">{currency(avgOrder)}</span>
            <span className="stat-label">Avg. Order Value</span>
          </div>
        </div>
      </div>

      <div className="content-grid">
        <div className="chart-card">
          <div className="table-header">
            <div>
              <h3>Sales Overview</h3>
              <span className="muted">{periodLabel} · {from} to {to}</span>
            </div>
            <div className="period-toggle no-print">
              {periods.map((p) => (
                <button
                  key={p.value}
                  className={`period-btn ${period === p.value ? "active" : ""}`}
                  onClick={() => setPeriod(p.value)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="chart chart-revenue">
            {buckets.map((b) => (
              <div className="chart-col" key={b.label} title={`${b.label}: ${currency(b.revenue)} (${b.orders} orders)`}>
                <span className="chart-value">{b.orders}</span>
                <div
                  className="chart-bar"
                  style={{ height: `${Math.max((b.revenue / maxRevenue) * 100, 2)}%` }}
                />
                <span className="chart-day">{b.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="table-card">
        <div className="table-header">
          <h3>Order History — {periodLabel}</h3>
        </div>
        <table>
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Platform</th>
              <th>Product Details</th>
              <th>Amount</th>
              <th>Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o.id}>
                <td className="mono">{o.id}</td>
                <td>{o.customer}</td>
                <td>{o.platform}</td>
                <td className="details-cell">{o.details}</td>
                <td>{currency(o.amount)}</td>
                <td>{o.date}</td>
                <td>
                  <span
                    className="badge"
                    style={{
                      background: `${statusColors[o.status]}18`,
                      color: statusColors[o.status],
                    }}
                  >
                    {o.status.replace(/_/g, " ")}
                  </span>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="empty">
                  No orders in this period.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
