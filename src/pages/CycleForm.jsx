export default function CycleForm({ form, setForm, editingId, onSubmit, onClose }) {
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{editingId ? `Edit ${editingId}` : "Create Cycle"}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={onSubmit} className="order-form">
          <label>
            Cycle Name
            <input
              type="text"
              value={form.name}
              onChange={set("name")}
              placeholder="e.g. December Push"
              required
            />
          </label>

          <div className="form-row">
            <label>
              Start Date
              <input type="date" value={form.startDate} onChange={set("startDate")} required />
            </label>
            <label>
              End Date
              <input type="date" value={form.endDate} onChange={set("endDate")} required />
            </label>
          </div>

          <div className="form-row">
            <label>
              Target Orders
              <input
                type="number"
                min="1"
                value={form.targetOrders}
                onChange={set("targetOrders")}
                placeholder="e.g. 500"
                required
              />
            </label>
            <label>
              Commission per Order (₹)
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.commissionRate}
                onChange={set("commissionRate")}
                placeholder="e.g. 15"
                required
              />
            </label>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingId ? "Save Changes" : "Create Cycle"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
