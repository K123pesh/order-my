import { useState } from "react";
import WalletForm from "./WalletForm";

const currency = (n) =>
  n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

const typeMeta = {
  add: { label: "Deposit", color: "#16a34a" },
  deduct: { label: "Withdraw", color: "#dc2626" },
  refund: { label: "Refund", color: "#2563eb" },
};

const tabs = [
  { value: "all", label: "All Transactions" },
  { value: "in", label: "Deposit History" },
  { value: "out", label: "Withdraw History" },
];

const emptyForm = { amount: "", note: "" };

export default function Wallet({ balance, setBalance, transactions, setTransactions }) {
  const [formOpen, setFormOpen] = useState(false);
  const [txnType, setTxnType] = useState("add");
  const [tab, setTab] = useState("all");
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const openForm = (type) => {
    setTxnType(type);
    setForm(emptyForm);
    setError("");
    setFormOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!(amount > 0)) {
      setError("Enter a valid amount.");
      return;
    }
    if (txnType === "deduct" && amount > balance) {
      setError("Insufficient balance for this withdrawal.");
      return;
    }

    const delta = txnType === "deduct" ? -amount : amount;
    const nextNum = Math.max(...transactions.map((t) => parseInt(t.id.split("-")[1])), 0) + 1;
    setBalance((prev) => prev + delta);
    setTransactions((prev) => [
      {
        id: `TXN-${nextNum}`,
        type: txnType,
        amount,
        note: form.note,
        date: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    setFormOpen(false);
  };

  const totalIn = transactions
    .filter((t) => t.type !== "deduct")
    .reduce((s, t) => s + t.amount, 0);
  const totalOut = transactions
    .filter((t) => t.type === "deduct")
    .reduce((s, t) => s + t.amount, 0);
  const inPct = totalIn + totalOut > 0 ? (totalIn / (totalIn + totalOut)) * 100 : 50;

  const visible = transactions.filter((t) =>
    tab === "all" ? true : tab === "in" ? t.type !== "deduct" : t.type === "deduct"
  );

  return (
    <div>
      <div className="page-header">
        <h1>Wallet</h1>
      </div>

      <div className="wallet-hero">
        <div className="wallet-hero-info">
          <span className="stat-label">My Wallet Balance</span>
          <span className="wallet-balance">{currency(balance)}</span>
          <span className="wallet-hero-sub">Available balance for settlements & payouts</span>
        </div>
        <div className="wallet-hero-actions">
          <button className="wallet-btn primary" onClick={() => openForm("add")}>
            + Deposit
          </button>
          <button className="wallet-btn" onClick={() => openForm("deduct")}>
            − Withdraw
          </button>
          <button className="wallet-btn" onClick={() => openForm("refund")}>
            ↩ Refund
          </button>
        </div>
      </div>

      <div className="wallet-grid">
        <div className="table-card funds-card">
          <div className="table-header">
            <h3>Funds Overview</h3>
          </div>
          <div className="donut-wrap">
            <div
              className="donut"
              style={{
                background: `conic-gradient(#16a34a 0 ${inPct}%, #f97316 ${inPct}% 100%)`,
              }}
            >
              <div className="donut-center">
                <strong>{currency(balance)}</strong>
                <span>Balance</span>
              </div>
            </div>
            <div className="donut-legend">
              <div className="legend-item">
                <span className="legend-dot" style={{ background: "#16a34a" }} />
                <span>Total In</span>
                <strong>{currency(totalIn)}</strong>
              </div>
              <div className="legend-item">
                <span className="legend-dot" style={{ background: "#f97316" }} />
                <span>Total Out</span>
                <strong>{currency(totalOut)}</strong>
              </div>
              <div className="legend-item">
                <span className="legend-dot" style={{ background: "#cbd5e1" }} />
                <span>Transactions</span>
                <strong>{transactions.length}</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="table-card wallet-history">
          <div className="table-header">
            <h3>Transaction History</h3>
            <div className="period-toggle no-print">
              {tabs.map((t) => (
                <button
                  key={t.value}
                  className={`period-btn ${tab === t.value ? "active" : ""}`}
                  onClick={() => setTab(t.value)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Txn ID</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Note</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((t) => {
                const meta = typeMeta[t.type];
                const isDebit = t.type === "deduct";
                return (
                  <tr key={t.id}>
                    <td className="mono">{t.id}</td>
                    <td>
                      <span
                        className="badge"
                        style={{ background: `${meta.color}18`, color: meta.color }}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td style={{ color: isDebit ? "#dc2626" : "#16a34a", fontWeight: 600 }}>
                      {isDebit ? "−" : "+"}{currency(t.amount)}
                    </td>
                    <td>{t.note}</td>
                    <td>{t.date}</td>
                  </tr>
                );
              })}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty">
                    No transactions in this view.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {formOpen && (
        <WalletForm
          type={txnType}
          form={form}
          setForm={setForm}
          balance={balance}
          error={error}
          onSubmit={handleSubmit}
          onClose={() => setFormOpen(false)}
        />
      )}
    </div>
  );
}
