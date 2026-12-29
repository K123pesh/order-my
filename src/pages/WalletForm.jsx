const transactionTypes = [
  { value: "add", label: "Deposit", title: "Deposit Money", submit: "Deposit" },
  { value: "deduct", label: "Withdraw", title: "Withdraw Money", submit: "Withdraw" },
  { value: "refund", label: "Refund", title: "Issue Refund", submit: "Issue Refund" },
];

export default function WalletForm({ type, form, setForm, balance, error, onSubmit, onClose }) {
  const meta = transactionTypes.find((t) => t.value === type);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{meta.title}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={onSubmit} className="order-form">
          <div className="balance-hint">
            Current balance: <strong>₹{balance.toLocaleString("en-IN")}</strong>
          </div>

          <label>
            Amount (₹)
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={form.amount}
              onChange={set("amount")}
              placeholder="0.00"
              required
            />
          </label>

          <label>
            Note / Reference
            <input
              type="text"
              value={form.note}
              onChange={set("note")}
              placeholder={type === "refund" ? "e.g. Refund for order ORD-1040" : "e.g. Wallet top-up via UPI"}
              required
            />
          </label>

          {error && <p className="form-error">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {meta.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
