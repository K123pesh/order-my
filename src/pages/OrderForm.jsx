import { platforms, orderStatuses } from "../data";

export default function OrderForm({ form, setForm, editingId, error, onSubmit, onClose }) {
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleScreenshots = (e) => {
    const files = Array.from(e.target.files);
    Promise.all(
      files.map(
        (file) =>
          new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve({ name: file.name, url: reader.result });
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(file);
          })
      )
    )
      .then((shots) =>
        setForm((current) => ({
          ...current,
          screenshots: [...current.screenshots, ...shots],
        }))
      )
      .catch(() => window.alert("Could not read one of the selected screenshots."));
    e.target.value = "";
  };

  const removeScreenshot = (index) => {
    setForm({
      ...form,
      screenshots: form.screenshots.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{editingId ? `Edit ${editingId}` : "Add New Order"}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={onSubmit} className="order-form">
          <div className="form-row">
            <label>
              Customer Name
              <input
                type="text"
                value={form.customer}
                onChange={set("customer")}
                placeholder="e.g. Aarav Sharma"
                required
              />
            </label>
            <label>
              Phone Number
              <input
                type="tel"
                value={form.phone || ""}
                onChange={set("phone")}
                placeholder="e.g. 9876543210"
              />
            </label>
          </div>

          <div className="form-row">
            <label>
              Platform
              <select value={form.platform} onChange={set("platform")} required>
                <option value="">Select platform</option>
                {platforms.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Bider Name
              <input
                type="text"
                value={form.bidderName || ""}
                onChange={set("bidderName")}
                placeholder="e.g. DIDI"
              />
            </label>
          </div>

          <label>
            Product Details
            <textarea
              value={form.details}
              onChange={set("details")}
              placeholder="e.g. Butter Chicken x2, Naan x4"
              rows={3}
              required
            />
          </label>

          <div className="form-row">
            <label>
              Order Amount (₹)
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={set("amount")}
                placeholder="0.00"
                required
              />
            </label>
            <label>
              Order Date
              <input type="date" value={form.date} onChange={set("date")} required />
            </label>
          </div>

          <label>
            Order Status
            <select value={form.status} onChange={set("status")}>
              {orderStatuses.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </label>

          {error && <p className="form-error" role="alert">{error}</p>}

          <label>
            Upload Screenshots
            <input type="file" accept="image/*" multiple onChange={handleScreenshots} />
          </label>

          {form.screenshots.length > 0 && (
            <div className="thumb-row upload-preview">
              {form.screenshots.map((s, i) => (
                <div key={s.name + i} className="thumb-wrap">
                  <img src={s.url} alt={s.name} className="thumb" />
                  <button
                    type="button"
                    className="thumb-remove"
                    onClick={() => removeScreenshot(i)}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingId ? "Save Changes" : "Create Order"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
