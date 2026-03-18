import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ordersApi } from "../api";
import { format } from "date-fns";

const STATUS_MAP = {
  confirmed: "pill-blue", cooking: "pill-yellow", ready: "pill-purple",
  served: "pill-green", settled: "pill-green", cancelled: "pill-red", draft: "pill-accent",
};
const TYPE_MAP = {
  dine_in: "Dine-in", takeaway: "Takeaway", delivery: "Delivery",
  zomato: "Zomato", swiggy: "Swiggy",
};

export default function Orders() {
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["orders", statusFilter, typeFilter],
    queryFn: () => ordersApi.getAll({ status: statusFilter || undefined, order_type: typeFilter || undefined }),
    refetchInterval: 20_000,
  });

  const totals = {
    revenue: orders.filter((o) => o.status === "settled").reduce((s, o) => s + parseFloat(o.grand_total || 0), 0),
    count: orders.filter((o) => o.status !== "cancelled").length,
    cancelled: orders.filter((o) => o.status === "cancelled").length,
  };

  if (isLoading) return <div className="loading-center"><div className="spinner" />Loading orders...</div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Orders</div>
        <div className="page-actions">
          <select className="form-input" style={{ width: "140px" }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            {["confirmed", "cooking", "ready", "served", "settled", "cancelled"].map((s) => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
          <select className="form-input" style={{ width: "130px" }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All Types</option>
            {Object.entries(TYPE_MAP).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>

      {/* Summary bar */}
      <div className="kpi-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)", marginBottom: "16px" }}>
        <div className="kpi-card green">
          <div className="kpi-label">Revenue (Settled)</div>
          <div className="kpi-value">₹{totals.revenue.toLocaleString("en-IN")}</div>
        </div>
        <div className="kpi-card blue">
          <div className="kpi-label">Total Orders</div>
          <div className="kpi-value">{totals.count}</div>
        </div>
        <div className="kpi-card red">
          <div className="kpi-label">Cancelled</div>
          <div className="kpi-value">{totals.cancelled}</div>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Order #</th>
              <th>Table / Type</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Amount</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && (
              <tr><td colSpan={8} style={{ textAlign: "center", padding: "40px", color: "var(--text2)" }}>No orders found</td></tr>
            )}
            {orders.map((o) => (
              <tr key={o.id}>
                <td style={{ color: "var(--accent)", fontWeight: "700" }}>#{o.order_number}</td>
                <td>
                  <div style={{ fontSize: "13px" }}>{o.table_number || "—"}</div>
                  <div style={{ fontSize: "11px", color: "var(--text2)" }}>{TYPE_MAP[o.order_type] || o.order_type}</div>
                </td>
                <td style={{ color: "var(--text2)", fontSize: "12px" }}>{o.customer_name || "—"}</td>
                <td style={{ color: "var(--text2)" }}>{o.item_count} items</td>
                <td style={{ fontWeight: "700", fontFamily: "var(--font2)" }}>₹{parseFloat(o.grand_total || 0).toFixed(2)}</td>
                <td style={{ color: "var(--text2)", fontSize: "12px", textTransform: "capitalize" }}>
                  {o.payment_method?.replace("_", " ") || "—"}
                </td>
                <td><span className={`pill ${STATUS_MAP[o.status] || "pill-blue"}`}>{o.status}</span></td>
                <td style={{ color: "var(--text3)", fontSize: "12px" }}>
                  {format(new Date(o.created_at), "hh:mm a")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
