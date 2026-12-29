import { useState } from "react";

const VALID_ID = "9145470140";
const VALID_PASSWORD = "Akki@5264";

export default function Login({ onLogin }) {
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!id.trim() || !password) {
      setError("Please enter your ID and password.");
      return;
    }
    const trimmedPassword = password.trim();
    if (id.trim() !== VALID_ID || trimmedPassword !== VALID_PASSWORD) {
      setError("Invalid ID or password. Please try again.");
      return;
    }
    onLogin({ name: "Admin User", email: "admin@company.com" });
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="login-brand">
          <span className="brand-logo">O</span>
          <div>
            <h1>ORDER</h1>
            <p>Order Management</p>
          </div>
        </div>

        <label className="login-field">
          User ID
          <input
            type="text"
            value={id}
            onChange={(e) => setId(e.target.value)}
            placeholder="Enter your ID"
            autoFocus
          />
        </label>

        <label className="login-field">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
          />
        </label>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn-primary login-btn">
          Sign In
        </button>

        <p className="login-hint">Authorized personnel only.</p>
      </form>
    </div>
  );
}
