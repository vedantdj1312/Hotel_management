import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { settingsApi } from "../api";
import { useAuthStore } from "../store";
import toast from "react-hot-toast";

const SECTIONS = [
  { key: "restaurant", label: "Restaurant Info", icon: "🏪" },
  { key: "tax", label: "Tax & GST", icon: "🧾" },
  { key: "payments", label: "Payment Methods", icon: "💳" },
  { key: "printing", label: "Printing", icon: "🖨️" },
  { key: "users", label: "Staff & Users", icon: "👤" },
  { key: "about", label: "About", icon: "ℹ️" },
];

export default function Settings() {
  const [activeSection, setActiveSection] = useState("restaurant");
  const { user } = useAuthStore();

  const { data: settings, isLoading } = useQuery({ queryKey: ["settings"], queryFn: settingsApi.get });
  const { data: users = [] } = useQuery({ queryKey: ["settings-users"], queryFn: settingsApi.getUsers, enabled: activeSection === "users" });

  const [form, setForm] = useState({});
  useEffect(() => { if (settings) setForm(settings); }, [settings]);

  const updateSettings = useMutation({
    mutationFn: (data) => settingsApi.update(data),
    onSuccess: () => toast.success("Settings saved!"),
    onError: (err) => toast.error(err.response?.data?.error || "Failed to save"),
  });

  const F = (key) => ({
    value: form[key] ?? "",
    onChange: (e) => setForm((p) => ({ ...p, [key]: e.target.value })),
  });

  if (isLoading) return <div className="loading-center"><div className="spinner" />Loading settings...</div>;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: "14px", minHeight: "500px" }}>
      {/* Nav */}
      <div className="card card-sm" style={{ padding: "10px" }}>
        <div style={{ fontSize: "11px", color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.8px", padding: "8px", marginBottom: "4px" }}>Settings</div>
        {SECTIONS.map((s) => (
          <div
            key={s.key}
            onClick={() => setActiveSection(s.key)}
            style={{
              display: "flex", alignItems: "center", gap: "10px",
              padding: "9px 12px", borderRadius: "8px", cursor: "pointer",
              background: activeSection === s.key ? "var(--accent-muted)" : "transparent",
              color: activeSection === s.key ? "var(--accent)" : "var(--text2)",
              marginBottom: "2px", fontSize: "13px", transition: "all 0.15s",
            }}
          >
            <span>{s.icon}</span>
            <span>{s.label}</span>
          </div>
        ))}
      </div>

      {/* Content */}
      <div className="card">
        {activeSection === "restaurant" && (
          <div>
            <div className="card-title" style={{ marginBottom: "20px" }}>
              Restaurant Information
            </div>
            <div className="grid-2" style={{ gap: "14px" }}>
              <div className="form-group col-span-2">
                <label className="form-label">Restaurant Name</label>
                <input className="form-input" {...F("name")} />
              </div>
              <div className="form-group col-span-2">
                <label className="form-label">Address</label>
                <textarea className="form-input" rows={2} {...F("address")} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" {...F("phone")} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" {...F("email")} />
              </div>
              <div className="form-group">
                <label className="form-label">GSTIN</label>
                <input className="form-input" {...F("gstin")} placeholder="27AABCU9603R1ZX" />
              </div>
              <div className="form-group">
                <label className="form-label">FSSAI License</label>
                <input className="form-input" {...F("fssai")} />
              </div>
              <div className="form-group">
                <label className="form-label">Currency</label>
                <select className="form-input" {...F("currency")}>
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Timezone</label>
                <select className="form-input" {...F("timezone")}>
                  <option value="Asia/Kolkata">Asia/Kolkata (IST +5:30)</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">America/New_York</option>
                </select>
              </div>
              <div className="form-group col-span-2">
                <label className="form-label">Receipt Footer Text</label>
                <textarea className="form-input" rows={2} {...F("receipt_footer")} placeholder="Thank you for visiting!" />
              </div>
            </div>
            <div style={{ marginTop: "20px" }}>
              <button
                className="btn btn-primary"
                onClick={() => updateSettings.mutate(form)}
                disabled={updateSettings.isPending}
              >
                {updateSettings.isPending ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        )}

        {activeSection === "tax" && (
          <div>
            <div className="card-title" style={{ marginBottom: "20px" }}>Tax & GST Configuration</div>
            <div className="grid-2" style={{ gap: "14px", maxWidth: "500px" }}>
              <div className="form-group">
                <label className="form-label">CGST Rate (%)</label>
                <input className="form-input" type="number" step="0.01" {...F("cgst_rate")} />
              </div>
              <div className="form-group">
                <label className="form-label">SGST Rate (%)</label>
                <input className="form-input" type="number" step="0.01" {...F("sgst_rate")} />
              </div>
              <div className="form-group">
                <label className="form-label">Service Charge (%)</label>
                <input className="form-input" type="number" step="0.01" {...F("service_charge")} />
              </div>
            </div>
            <div style={{ marginTop: "16px", padding: "14px", background: "var(--card2)", borderRadius: "var(--radius-md)", maxWidth: "500px" }}>
              <div style={{ fontSize: "12px", color: "var(--text2)", marginBottom: "8px" }}>Preview for ₹1,000 order</div>
              {[
                ["Subtotal", "₹1,000.00"],
                [`CGST (${form.cgst_rate || 2.5}%)`, `₹${((form.cgst_rate || 2.5) * 10).toFixed(2)}`],
                [`SGST (${form.sgst_rate || 2.5}%)`, `₹${((form.sgst_rate || 2.5) * 10).toFixed(2)}`],
                ["Grand Total", `₹${(1000 + ((form.cgst_rate || 2.5) + (form.sgst_rate || 2.5)) * 10).toFixed(2)}`],
              ].map(([l, v]) => (
                <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}>
                  <span style={{ color: "var(--text2)" }}>{l}</span>
                  <span style={{ fontWeight: "600" }}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: "20px" }}>
              <button className="btn btn-primary" onClick={() => updateSettings.mutate(form)} disabled={updateSettings.isPending}>
                {updateSettings.isPending ? "Saving..." : "Save Tax Settings"}
              </button>
            </div>
          </div>
        )}

        {activeSection === "payments" && (
          <div>
            <div className="card-title" style={{ marginBottom: "20px" }}>Payment Methods</div>
            {["Cash", "Card / POS", "UPI / QR", "Wallet", "Online (Swiggy/Zomato)", "Split Payment"].map((method) => (
              <div key={method} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                <span style={{ fontSize: "14px" }}>{method}</span>
                <div className="toggle on" onClick={(e) => e.currentTarget.classList.toggle("on")} />
              </div>
            ))}
          </div>
        )}

        {activeSection === "printing" && (
          <div>
            <div className="card-title" style={{ marginBottom: "20px" }}>Printing Configuration</div>
            <div style={{ maxWidth: "400px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div className="form-group">
                <label className="form-label">Printer Type</label>
                <select className="form-input" {...F("printer_type")}>
                  <option value="thermal_80mm">Thermal 80mm</option>
                  <option value="thermal_58mm">Thermal 58mm</option>
                  <option value="dot_matrix">Dot Matrix</option>
                  <option value="inkjet">Inkjet / LaserJet</option>
                </select>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {["Auto-print KOT on order", "Auto-print bill on settle", "Print customer copy", "Print kitchen copy"].map((opt) => (
                  <div key={opt} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: "var(--card2)", borderRadius: "var(--radius-md)" }}>
                    <span style={{ fontSize: "13px" }}>{opt}</span>
                    <div className="toggle on" onClick={(e) => e.currentTarget.classList.toggle("on")} />
                  </div>
                ))}
              </div>
              <button className="btn btn-primary" style={{ width: "fit-content" }} onClick={() => toast.success("Printer settings saved!")}>Save</button>
            </div>
          </div>
        )}

        {activeSection === "users" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div className="card-title" style={{ margin: 0 }}>Staff & Users</div>
              <button className="btn btn-primary btn-sm" onClick={() => toast("Add user form coming soon!")}>+ Add User</button>
            </div>
            <table className="data-table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Last Login</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div style={{ width: "30px", height: "30px", borderRadius: "50%", background: "var(--accent-muted)", color: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: "700" }}>
                          {u.name?.[0]?.toUpperCase()}
                        </div>
                        <span style={{ fontWeight: "500" }}>{u.name}</span>
                        {u.email === user?.email && <span className="pill pill-accent" style={{ fontSize: "10px", padding: "2px 8px" }}>You</span>}
                      </div>
                    </td>
                    <td style={{ color: "var(--text2)", fontSize: "12px" }}>{u.email}</td>
                    <td><span className="pill pill-blue" style={{ textTransform: "capitalize" }}>{u.role}</span></td>
                    <td><span className={`pill ${u.is_active ? "pill-green" : "pill-red"}`}>{u.is_active ? "Active" : "Inactive"}</span></td>
                    <td style={{ color: "var(--text3)", fontSize: "12px" }}>{u.last_login ? new Date(u.last_login).toLocaleDateString() : "Never"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeSection === "about" && (
          <div style={{ maxWidth: "500px" }}>
            <div className="card-title" style={{ marginBottom: "20px" }}>About RestoPOS</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {[
                ["Version", "1.0.0"],
                ["Build", "2024-01"],
                ["Stack", "React + Node.js + PostgreSQL"],
                ["License", "MIT"],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", background: "var(--card2)", borderRadius: "var(--radius-md)" }}>
                  <span style={{ color: "var(--text2)", fontSize: "13px" }}>{k}</span>
                  <span style={{ fontSize: "13px", fontWeight: "500" }}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: "20px", padding: "16px", background: "var(--accent-muted)", borderRadius: "var(--radius-md)", border: "1px solid var(--accent)20" }}>
              <p style={{ fontSize: "13px", color: "var(--text2)", lineHeight: "1.7" }}>
                RestoPOS is an industry-level restaurant management system inspired by Petpooja. Built with React, Node.js, PostgreSQL, and Socket.IO for real-time kitchen updates.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
