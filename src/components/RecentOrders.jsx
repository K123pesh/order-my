import { statusColors } from "../data";

const currency = (n) =>
  n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export default function RecentOrders({ orders }) {
  return (
    <div className="table-card">
      <div className="table-header">
        <h3>Recent Orders</h3>
        <a href="#" onClick={(e) => e.preventDefault()}>View all</a>
      </div>
      <table>
        <thead>
          <tr>
            <th>Order ID</th>
            <th>Customer</th>
            <th>Items</th>
            <th>Amount</th>
            <th>Status</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {orders.slice(0, 5).map((o) => (
            <tr key={o.id}>
              <td className="mono">{o.id}</td>
              <td>{o.customer}</td>
              <td>{o.items}</td>
              <td>{currency(o.amount)}</td>
              <td>
                <span
                  className="badge"
                  style={{
                    background: `${statusColors[o.status] || "#64748b"}18`,
                    color: statusColors[o.status] || "#64748b",
                  }}
                >
                  {o.status}
                </span>
              </td>
              <td>{o.date}</td>
            </tr>
          ))}
          {orders.length === 0 && (
            <tr>
              <td colSpan={6} className="empty">No orders yet.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
