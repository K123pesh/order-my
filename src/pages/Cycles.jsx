import { useState } from "react";
import CycleForm from "./CycleForm";
import { statusColors } from "../data";

const currency = (n) =>
  n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

const today = () => new Date().toISOString().slice(0, 10);

const cycleStatus = (c) => {
  const t = today();
  if (t < c.startDate) return "upcoming";
  if (t > c.endDate) return "ended";
  return "active";
};

const statusBadgeColors = {
  active: { bg: "#16a34a18", fg: "#16a34a" },
  upcoming: { bg: "#2563eb18", fg: "#2563eb" },
  ended: { bg: "#64748b18", fg: "#64748b" },
};

const inRange = (date, c) => date >= c.startDate && date <= c.endDate;

const emptyForm = {
  name: "",
  startDate: today(),
  endDate: "",
  targetOrders: "",
  commissionRate: "",
};

export default function Cycles({ cycles, setCycles, orders }) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (cycle) => {
    setEditingId(cycle.id);
    setForm({
      name: cycle.name,
      startDate: cycle.startDate,
      endDate: cycle.endDate,
      targetOrders: cycle.targetOrders,
      commissionRate: cycle.commissionRate,
    });
    setFormOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      name: form.name,
      startDate: form.startDate,
      endDate: form.endDate,
      targetOrders: Number(form.targetOrders),
      commissionRate: Number(form.commissionRate),
    };
    if (editingId) {
      setCycles((prev) => prev.map((c) => (c.id === editingId ? { ...c, ...data } : c)));
    } else {
      const nextNum = Math.max(...cycles.map((c) => parseInt(c.id.split("-")[1]))) + 1;
      setCycles((prev) => [{ id: `CYC-${String(nextNum).padStart(2, "0")}`, ...data }, ...prev]);
    }
    setFormOpen(false);
  };

  const handleDelete = (id) => {
    if (!window.confirm(`Delete this cycle? This cannot be undone.`)) return;
    setCycles((prev) => prev.filter((c) => c.id !== id));
  };

  const cycleOrders = (c) => orders.filter((o) => inRange(o.date, c));
  const completedOrders = (c) => cycleOrders(c).filter((o) => o.status === "delivered");

  return (
    <div>
      <div className="page-header">
        <h1>Cycle Management</h1>
        <button className="btn-primary" onClick={openAdd}>
          + Create Cycle
        </button>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Cycle</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Target Orders</th>
              <th>Completed</th>
              <th>Progress</th>
              <th>Commission Earned</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {cycles.map((c) => {
              const completed = completedOrders(c).length;
              const pct = Math.min(100, Math.round((completed / c.targetOrders) * 100));
              const commission = completed * c.commissionRate;
              const st = cycleStatus(c);
              const expanded = expandedId === c.id;
              return (
                <CycleRows
                  key={c.id}
                  cycle={c}
                  completed={completed}
                  pct={pct}
                  commission={commission}
                  status={st}
                  expanded={expanded}
                  orders={cycleOrders(c)}
                  onToggle={() => setExpandedId(expanded ? null : c.id)}
                  onEdit={() => openEdit(c)}
                  onDelete={() => handleDelete(c.id)}
                />
              );
            })}
            {cycles.length === 0 && (
              <tr>
                <td colSpan={9} className="empty">
                  No cycles yet. Click "Create Cycle" to start one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {formOpen && (
        <CycleForm
          form={form}
          setForm={setForm}
          editingId={editingId}
          onSubmit={handleSubmit}
          onClose={() => setFormOpen(false)}
        />
      )}
    </div>
  );
}

function CycleRows({ cycle, completed, pct, commission, status, expanded, orders, onToggle, onEdit, onDelete }) {
  const colors = statusBadgeColors[status];
  return (
    <>
      <tr>
        <td>
          <div className="mono">{cycle.id}</div>
          <div>{cycle.name}</div>
        </td>
        <td>{cycle.startDate}</td>
        <td>{cycle.endDate}</td>
        <td>{cycle.targetOrders}</td>
        <td>{completed}</td>
        <td>
          <div className="progress-wrap">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
            <span className="progress-label">{pct}%</span>
          </div>
        </td>
        <td>{currency(commission)}</td>
        <td>
          <span className="badge" style={{ background: colors.bg, color: colors.fg }}>
            {status}
          </span>
        </td>
        <td>
          <button className="btn-link" onClick={onToggle}>
            {expanded ? "Hide" : "View"}
          </button>
          <button className="btn-link" onClick={onEdit}>
            Edit
          </button>
          <button className="btn-link danger" onClick={onDelete}>
            Delete
          </button>
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={9} className="cycle-detail">
            <h4>Orders in this cycle ({orders.length})</h4>
            {orders.length === 0 ? (
              <p className="muted">No orders fall within this cycle's date range.</p>
            ) : (
              <table className="nested-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Platform</th>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="mono">{o.id}</td>
                      <td>{o.customer}</td>
                      <td>{o.platform}</td>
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
                </tbody>
              </table>
            )}
          </td>
        </tr>
      )}
    </>
  );
}
