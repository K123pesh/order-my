export default function OrdersChart({ orders }) {
  const weeklyOrders = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const dateKey = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
    return {
      day: date.toLocaleDateString("en-IN", { weekday: "short" }),
      orders: orders.filter((order) => order.date === dateKey).length,
    };
  });
  const max = Math.max(...weeklyOrders.map((day) => day.orders), 1);
  return (
    <div className="chart-card">
      <div className="table-header">
        <div>
          <h3>Performance Overview</h3>
          <span className="muted">Orders this week</span>
        </div>
      </div>
      <div className="chart">
        {weeklyOrders.map((day, index) => (
          <div className="chart-col" key={`${day.day}-${index}`}>
            <span className="chart-value">{day.orders}</span>
            <div
              className="chart-bar"
              style={{ height: `${(day.orders / max) * 100}%` }}
            />
            <span className="chart-day">{day.day}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
