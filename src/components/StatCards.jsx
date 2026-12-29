const currency = (n) =>
  n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

const Delta = ({ value }) => {
  if (value === null || value === undefined) return null;
  const up = value >= 0;
  return (
    <span className={`delta ${up ? "up" : "down"}`}>
      {up ? "▲" : "▼"} {Math.abs(value)}%
    </span>
  );
};

export default function StatCards({
  orders,
  balance,
  totalCommission,
  orderDelta,
  revenueDelta,
}) {
  const deliveredOrders = orders.filter((order) => order.status === "delivered").length;
  const cards = [
    { label: "Total Orders", value: orders.length.toLocaleString(), icon: "🧾", accent: "#4f46e5", compare: "orderDelta" },
    { label: "Pending Orders", value: orders.filter((order) => order.status === "pending").length, icon: "⏳", accent: "#d97706" },
    { label: "Delivered Orders", value: deliveredOrders.toLocaleString(), icon: "✅", accent: "#16a34a" },
    { label: "Total Amount", value: currency(orders.reduce((sum, order) => sum + Number(order.amount || 0), 0)), icon: "💰", accent: "#0891b2", compare: "revenueDelta" },
    { label: "Total Commission", value: currency(totalCommission), icon: "📊", accent: "#7c3aed" },
    { label: "Wallet Balance", value: currency(balance), icon: "👛", accent: "#db2777" },
  ];
  const deltas = { orderDelta, revenueDelta };
  return (
    <div className="stat-grid">
      {cards.map((c) => (
        <div className="stat-card" key={c.label}>
          <div className="stat-icon" style={{ background: `${c.accent}1a`, color: c.accent }}>
            {c.icon}
          </div>
          <div className="stat-body">
            <span className="stat-value">{c.value}</span>
            <span className="stat-label">{c.label}</span>
            {c.compare && deltas[c.compare] !== undefined && (
              <span className="stat-compare">
                vs last week <Delta value={deltas[c.compare]} />
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
