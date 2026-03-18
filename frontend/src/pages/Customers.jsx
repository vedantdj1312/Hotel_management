import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { customersApi } from "../api";
import toast from "react-hot-toast";
import { format } from "date-fns";

export default function Customers() {
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });
  const queryClient = useQueryClient();

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ["customers", search],
    queryFn: () => customersApi.getAll({ search: search || undefined }),
  });

  const createCustomer = useMutation({
    mutationFn: (data) => customersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(["customers"]);
      toast.success("Customer added!");
      setShowAdd(false);
      setForm({ name: "", phone: "", email: "", address: "" });
    },
    onError: (err) => toast.error(err.response?.data?.error || "Failed"),
  });

  const totalSpent = customers.reduce((s, c) => s + parseFloat(c.total_spent || 0), 0);
  const totalOrders = customers.reduce((s, c) => s + parseInt(c.total_orders || 0), 0);

  if (isLoading) return <div className="loading-center"><div className="spinner" />Loading customers...</div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Customers</div>
        <div className="page-actions">
          <div className="search-wrap">
            <span className="search-icon">🔍</span>
            <input
              className="form-input"
              style={{ paddingLeft: "34px", width: "220px" }}
              placeholder="Search by name or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Add Customer</button>
        </div>
      </div>

      {/* Stats */}
      <div className="kpi-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)", marginBottom: "20px" }}>
        <div className="kpi-card blue">
          <div className="kpi-label">Total Customers</div>
          <div className="kpi-value">{customers.length}</div>
        </div>
        <div className="kpi-card green">
          <div className="kpi-label">Total Revenue</div>
          <div className="kpi-value">₹{totalSpent.toLocaleString("en-IN")}</div>
        </div>
        <div className="kpi-card yellow">
          <div className="kpi-label">Total Orders</div>
          <div className="kpi-value">{totalOrders}</div>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Total Orders</th>
              <th>Total Spent</th>
              <th>Loyalty Points</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{
                      width: "34px", height: "34px", borderRadius: "50%",
                      background: "var(--accent-muted)", color: "var(--accent)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontWeight: "700", fontSize: "13px", flexShrink: 0,
                    }}>
                      {c.name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: "500" }}>{c.name}</div>
                      {c.created_at && (
                        <div style={{ fontSize: "11px", color: "var(--text3)" }}>
                          Since {format(new Date(c.created_at), "MMM yyyy")}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td style={{ color: "var(--text2)" }}>{c.phone || "—"}</td>
                <td style={{ color: "var(--text2)", fontSize: "12px" }}>{c.email || "—"}</td>
                <td style={{ fontWeight: "700", fontFamily: "var(--font2)" }}>{c.total_orders}</td>
                <td style={{ fontWeight: "700", fontFamily: "var(--font2)", color: "var(--green)" }}>
                  ₹{parseFloat(c.total_spent || 0).toLocaleString("en-IN")}
                </td>
                <td>
                  <span style={{ color: "var(--yellow)", fontWeight: "700" }}>⭐ {c.loyalty_points}</span>
                </td>
                <td>
                  <button className="btn btn-ghost btn-sm" style={{ fontSize: "11px" }} onClick={() => toast(`Viewing ${c.name}`)}>
                    View
                  </button>
                </td>
              </tr>
            ))}
            {customers.length === 0 && (
              <tr><td colSpan={7} style={{ textAlign: "center", padding: "40px", color: "var(--text2)" }}>
                {search ? "No customers match your search" : "No customers yet"}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Customer Modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Add Customer</div>
              <button className="modal-close" onClick={() => setShowAdd(false)}>✕</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Customer name" />
              </div>
              <div className="form-group">
                <label className="form-label">Phone *</label>
                <input className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Mobile number" />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email address" />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-input" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Delivery address" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowAdd(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                disabled={createCustomer.isPending || !form.name || !form.phone}
                onClick={() => createCustomer.mutate(form)}
              >
                {createCustomer.isPending ? "Adding..." : "Add Customer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
