import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { reportsApi } from "../api";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from "recharts";
import { format, subDays } from "date-fns";

const COLORS = ["#ff6b35", "#3b82f6", "#22c55e", "#f59e0b", "#a78bfa", "#ec4899"];

const toDateStr = (d) => format(d, "yyyy-MM-dd");

export default function Reports() {
  const [tab, setTab] = useState("sales");
  const [from, setFrom] = useState(toDateStr(subDays(new Date(), 6)));
  const [to, setTo] = useState(toDateStr(new Date()));

  const { data: salesData = [] } = useQuery({
    queryKey: ["reports-sales", from, to],
    queryFn: () => reportsApi.getSales({ from, to }),
  });
  const { data: itemData = [] } = useQuery({
    queryKey: ["reports-items", from, to],
    queryFn: () => reportsApi.getItemwise({ from, to }),
    enabled: tab === "items",
  });
  const { data: paymentData = [] } = useQuery({
    queryKey: ["reports-payments", to],
    queryFn: () => reportsApi.getPayments({ date: to }),
    enabled: tab === "payments",
  });
  const { data: taxData = [] } = useQuery({
    queryKey: ["reports-tax", from, to],
    queryFn: () => reportsApi.getTax({ from, to }),
    enabled: tab === "tax",
  });

  const totalRevenue = salesData.reduce((s, r) => s + parseFloat(r.revenue || 0), 0);
  const totalOrders = salesData.reduce((s, r) => s + parseInt(r.total_orders || 0), 0);
  const totalTax = salesData.reduce((s, r) => s + parseFloat(r.total_tax || 0), 0);

  const chartData = salesData.map((r) => ({
    date: r.period ? format(new Date(r.period), "dd MMM") : "",
    revenue: parseFloat(r.revenue || 0),
    orders: parseInt(r.total_orders || 0),
  }));

  const TABS = [
    { key: "sales", label: "Sales" },
    { key: "items", label: "Item-wise" },
    { key: "payments", label: "Payments" },
    { key: "tax", label: "GST / Tax" },
  ];

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Reports & Analytics</div>
        <div className="page-actions">
          <input type="date" className="form-input" style={{ width: "150px" }} value={from} onChange={(e) => setFrom(e.target.value)} />
          <span style={{ color: "var(--text2)", fontSize: "13px" }}>to</span>
          <input type="date" className="form-input" style={{ width: "150px" }} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="kpi-grid" style={{ marginBottom: "20px" }}>
        <div className="kpi-card green">
          <span className="kpi-icon">💰</span>
          <div className="kpi-label">Total Revenue</div>
          <div className="kpi-value">₹{totalRevenue.toLocaleString("en-IN")}</div>
        </div>
        <div className="kpi-card blue">
          <span className="kpi-icon">📋</span>
          <div className="kpi-label">Total Orders</div>
          <div className="kpi-value">{totalOrders}</div>
        </div>
        <div className="kpi-card yellow">
          <span className="kpi-icon">🧾</span>
          <div className="kpi-label">Avg Order Value</div>
          <div className="kpi-value">₹{totalOrders ? Math.round(totalRevenue / totalOrders) : 0}</div>
        </div>
        <div className="kpi-card purple">
          <span className="kpi-icon">📊</span>
          <div className="kpi-label">Total GST</div>
          <div className="kpi-value">₹{totalTax.toLocaleString("en-IN")}</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "4px", background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: "4px", marginBottom: "16px", width: "fit-content" }}>
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`btn btn-sm ${tab === t.key ? "btn-primary" : "btn-ghost"}`}
            style={{ border: "none" }}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Sales Tab */}
      {tab === "sales" && (
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "14px" }}>
          <div className="card">
            <div className="card-title">Daily Revenue <span className="card-subtitle">₹</span></div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <XAxis dataKey="date" tick={{ fill: "var(--text3)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--text3)", fontSize: 11 }} axisLine={false} tickLine={false} width={50} />
                <Tooltip
                  contentStyle={{ background: "var(--card2)", border: "1px solid var(--border)", borderRadius: "8px", fontSize: "12px" }}
                  formatter={(v) => [`₹${v.toLocaleString("en-IN")}`, "Revenue"]}
                />
                <Bar dataKey="revenue" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="card">
            <div className="card-title">Daily Orders</div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData}>
                <XAxis dataKey="date" tick={{ fill: "var(--text3)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--text3)", fontSize: 11 }} axisLine={false} tickLine={false} width={30} />
                <Tooltip contentStyle={{ background: "var(--card2)", border: "1px solid var(--border)", borderRadius: "8px", fontSize: "12px" }} />
                <Line type="monotone" dataKey="orders" stroke="var(--blue)" strokeWidth={2} dot={{ fill: "var(--blue)", r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Table */}
          <div className="card" style={{ gridColumn: "1 / -1", padding: 0, overflow: "hidden" }}>
            <table className="data-table">
              <thead>
                <tr><th>Date</th><th>Orders</th><th>Cancelled</th><th>Revenue</th><th>Avg Order</th><th>GST</th></tr>
              </thead>
              <tbody>
                {salesData.map((r) => (
                  <tr key={r.period}>
                    <td style={{ fontWeight: "500" }}>{r.period ? format(new Date(r.period), "dd MMM yyyy") : "—"}</td>
                    <td>{r.total_orders}</td>
                    <td style={{ color: "var(--red)" }}>{r.cancelled_orders}</td>
                    <td style={{ fontWeight: "700", fontFamily: "var(--font2)", color: "var(--green)" }}>₹{parseFloat(r.revenue || 0).toLocaleString("en-IN")}</td>
                    <td>₹{Math.round(r.avg_order_value || 0)}</td>
                    <td style={{ color: "var(--text2)" }}>₹{parseFloat(r.total_tax || 0).toFixed(2)}</td>
                  </tr>
                ))}
                {salesData.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", padding: "40px", color: "var(--text2)" }}>No data for selected period</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Item-wise Tab */}
      {tab === "items" && (
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "14px" }}>
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <table className="data-table">
              <thead><tr><th>#</th><th>Item Name</th><th>Qty Sold</th><th>Orders</th><th>Revenue</th></tr></thead>
              <tbody>
                {itemData.map((r, i) => (
                  <tr key={r.item_name}>
                    <td style={{ color: "var(--text3)" }}>{i + 1}</td>
                    <td style={{ fontWeight: "500" }}>{r.item_name}</td>
                    <td style={{ fontWeight: "700", color: "var(--accent)", fontFamily: "var(--font2)" }}>{r.qty_sold}</td>
                    <td style={{ color: "var(--text2)" }}>{r.order_count}</td>
                    <td style={{ fontWeight: "700", fontFamily: "var(--font2)", color: "var(--green)" }}>₹{parseFloat(r.revenue || 0).toLocaleString("en-IN")}</td>
                  </tr>
                ))}
                {itemData.length === 0 && <tr><td colSpan={5} style={{ textAlign: "center", padding: "40px", color: "var(--text2)" }}>No data</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="card">
            <div className="card-title">Top 6 Items</div>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={itemData.slice(0, 6)} dataKey="qty_sold" nameKey="item_name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}>
                  {itemData.slice(0, 6).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "var(--card2)", border: "1px solid var(--border)", borderRadius: "8px", fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Payments Tab */}
      {tab === "payments" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <table className="data-table">
              <thead><tr><th>Payment Method</th><th>Orders</th><th>Total</th></tr></thead>
              <tbody>
                {paymentData.map((r) => (
                  <tr key={r.payment_method}>
                    <td style={{ fontWeight: "500", textTransform: "capitalize" }}>{r.payment_method?.replace("_", " ")}</td>
                    <td>{r.orders}</td>
                    <td style={{ fontWeight: "700", fontFamily: "var(--font2)", color: "var(--green)" }}>₹{parseFloat(r.total || 0).toLocaleString("en-IN")}</td>
                  </tr>
                ))}
                {paymentData.length === 0 && <tr><td colSpan={3} style={{ textAlign: "center", padding: "40px", color: "var(--text2)" }}>No payment data today</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="card">
            <div className="card-title">Payment Breakdown</div>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={paymentData} dataKey="total" nameKey="payment_method" cx="50%" cy="50%" outerRadius={80} label>
                  {paymentData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Tooltip contentStyle={{ background: "var(--card2)", border: "1px solid var(--border)", borderRadius: "8px", fontSize: "12px" }} formatter={(v) => [`₹${parseFloat(v).toLocaleString("en-IN")}`]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tax Tab */}
      {tab === "tax" && (
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <table className="data-table">
            <thead><tr><th>Date</th><th>Taxable Amount</th><th>CGST (2.5%)</th><th>SGST (2.5%)</th><th>Total Tax</th><th>Gross Total</th></tr></thead>
            <tbody>
              {taxData.map((r) => (
                <tr key={r.date}>
                  <td style={{ fontWeight: "500" }}>{r.date ? format(new Date(r.date), "dd MMM yyyy") : "—"}</td>
                  <td>₹{parseFloat(r.taxable_amount || 0).toLocaleString("en-IN")}</td>
                  <td style={{ color: "var(--blue)" }}>₹{parseFloat(r.cgst || 0).toFixed(2)}</td>
                  <td style={{ color: "var(--purple)" }}>₹{parseFloat(r.sgst || 0).toFixed(2)}</td>
                  <td style={{ fontWeight: "700", color: "var(--yellow)" }}>₹{parseFloat(r.total_tax || 0).toFixed(2)}</td>
                  <td style={{ fontWeight: "700", fontFamily: "var(--font2)", color: "var(--green)" }}>₹{parseFloat(r.gross_total || 0).toLocaleString("en-IN")}</td>
                </tr>
              ))}
              {taxData.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", padding: "40px", color: "var(--text2)" }}>No tax data for selected period</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
