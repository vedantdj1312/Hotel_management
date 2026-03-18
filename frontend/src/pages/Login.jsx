import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store";
import { authApi } from "../api";
import toast from "react-hot-toast";

export default function Login() {
  const [email, setEmail] = useState("admin@restpos.com");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await authApi.login({ email, password });
      setAuth(data.user, data.token);
      toast.success(`Welcome back, ${data.user.name}!`);
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.error || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--bg)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "20px",
    }}>
      <div style={{ width: "100%", maxWidth: "400px" }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "36px" }}>
          <div style={{
            width: "60px", height: "60px",
            background: "var(--accent)",
            borderRadius: "16px",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "24px", fontWeight: "700", color: "#fff",
            fontFamily: "var(--font2)",
            margin: "0 auto 16px",
          }}>RP</div>
          <h1 style={{ fontFamily: "var(--font2)", fontSize: "28px", fontWeight: "700", marginBottom: "6px" }}>
            RestoPOS
          </h1>
          <p style={{ color: "var(--text2)", fontSize: "14px" }}>
            Restaurant Management System
          </p>
        </div>

        {/* Card */}
        <div className="card" style={{ padding: "28px" }}>
          <h2 style={{ fontFamily: "var(--font2)", fontSize: "18px", fontWeight: "600", marginBottom: "6px" }}>
            Sign in
          </h2>
          <p style={{ color: "var(--text2)", fontSize: "13px", marginBottom: "24px" }}>
            Enter your credentials to access the dashboard
          </p>

          <form onSubmit={handleLogin}>
            <div className="form-group" style={{ marginBottom: "14px" }}>
              <label className="form-label">Email address</label>
              <input
                className="form-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@restpos.com"
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: "20px" }}>
              <label className="form-label">Password</label>
              <input
                className="form-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary btn-full btn-lg"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign in →"}
            </button>
          </form>

          <div style={{ marginTop: "20px", padding: "14px", background: "var(--card2)", borderRadius: "var(--radius-md)" }}>
            <p style={{ fontSize: "11px", color: "var(--text2)", marginBottom: "8px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Demo Accounts
            </p>
            {[
              { label: "Admin", email: "admin@restpos.com" },
              { label: "Manager", email: "manager@restpos.com" },
              { label: "Cashier", email: "cashier@restpos.com" },
            ].map((acc) => (
              <div
                key={acc.email}
                style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}
              >
                <span style={{ fontSize: "12px", color: "var(--text2)" }}>{acc.label}</span>
                <button
                  type="button"
                  style={{ fontSize: "12px", color: "var(--accent)", background: "none", border: "none", cursor: "pointer" }}
                  onClick={() => { setEmail(acc.email); setPassword("admin123"); }}
                >
                  {acc.email}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
