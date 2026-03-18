import { useQuery } from "@tanstack/react-query";
import { reportsApi, ordersApi } from "../api";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import { format } from "date-fns";

const STATUS_COLORS = {
  confirmed: "var(--blue)", cooking: "var(--yellow)",
  ready: "var(--purple)", served: "var(--green)",
  settled: "var(--green)", cancelled: "var(--red)",
};

function StatusPill({ status }) {
  const map = {
    confirmed: "pill-blue", cooking: "pill-yellow", ready: "pill-purple",
    served: "pill-green", settled: "pill-green", cancelled: "pill-red",
  };
  return <span className={`pill ${map[status] || "pill-blue"}`}>{status}</span>;
}

const CHART_COLORS = ["#ff6b35", "#3b82f6", "#22c55e", "#f59e0b", "#a78bfa"];

export default function Dashboard() {
  const { data: dash, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: reportsApi.getDashboard,
    refetchInterval: 60_000,
  });
  const { data: recentOrders } = useQuery({
    queryKey: ["orders", "recent"],
    queryFn: () => ordersApi.getAll({ limit: 8 }),
    refetchInterval: 30_000,
  });

  if (isLoading) return (
    <div className="loading-center">
      <div className="spinner" />
      Loading dashboard...
    </div>
  );

  const t = dash?.today || {};
  const hourly = (dash?.hourly || []).map((h) => ({
    hour: `${h.hour > 12 ? h.hour - 12 : h.hour}${h.hour >= 12 ? "PM" : "AM"}`,
    revenue: parseFloat(h.revenue),
    orders: parseInt(h.orders),
  }));

  const topItems = dash?.topItems || [];
  const tables = dash?.tables || {};

  return (
    <div>
      {/* KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card green">
          <span className="kpi-icon">💰</span>
          <div className="kpi-label">Today's Revenue</div>
          <div className="kpi-value">₹{parseFloat(t.revenue || 0).toLocaleString("en-IN")}</div>
          <div className="kpi-change up">↑ Live count</div>
        </div>
        <div className="kpi-card blue">
          <span className="kpi-icon">📋</span>
          <div className="kpi-label">Total Orders</div>
          <div className="kpi-value">{t.total_orders || 0}</div>
          <div className="kpi-change up">Today</div>
        </div>
        <div className="kpi-card yellow">
          <span className="kpi-icon">🧾</span>
          <div className="kpi-label">Avg Order Value</div>
          <div className="kpi-value">₹{Math.round(t.avg_order_value || 0)}</div>
          <div className="kpi-change up">Per order</div>
        </div>
        <div className="kpi-card red">
          <span className="kpi-icon">❌</span>
          <div className="kpi-label">Cancelled</div>
          <div className="kpi-value">{t.cancelled_orders || 0}</div>
          <div className="kpi-change down">Today</div>
        </div>
      </div>

      {/* Charts row */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "14px", marginBottom: "14px" }}>
        <div className="card">
          <div className="card-title">
            Hourly Revenue
            <span className="card-subtitle">Today (₹)</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={hourly}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="hour" tick={{ fill: "var(--text3)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "var(--text3)", fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
              <Tooltip
                contentStyle={{ background: "var(--card2)", border: "1px solid var(--border)", borderRadius: "8px", fontSize: "12px" }}
                formatter={(val) => [`₹${val.toLocaleString("en-IN")}`, "Revenue"]}
              />
              <Area type="monotone" dataKey="revenue" stroke="var(--accent)" strokeWidth={2} fill="url(#revGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-title">
            Order Types
            <span className="card-subtitle">Today</span>
          </div>
          <div style={{ marginTop: "8px" }}>
            {[
              { label: "Dine-in", val: t.dine_in || 0, color: "var(--accent)" },
              { label: "Takeaway", val: t.takeaway || 0, color: "var(--blue)" },
              { label: "Delivery", val: t.delivery || 0, color: "var(--green)" },
            ].map((item) => {
              const total = (t.dine_in || 0) + (t.takeaway || 0) + (t.delivery || 0) || 1;
              const pct = Math.round((item.val / total) * 100);
              return (
                <div key={item.label} style={{ marginBottom: "14px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                    <span style={{ fontSize: "13px", color: "var(--text2)" }}>{item.label}</span>
                    <span style={{ fontSize: "13px", fontWeight: "600" }}>{item.val}</span>
                  </div>
                  <div style={{ height: "6px", background: "var(--card2)", borderRadius: "3px", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${pct}%`, background: item.color, borderRadius: "3px", transition: "width 0.5s" }} />
                  </div>
                </div>
              );
            })}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "8px" }}>
              <div style={{ background: "var(--card2)", borderRadius: "var(--radius-md)", padding: "10px", textAlign: "center" }}>
                <div style={{ fontSize: "11px", color: "var(--text2)", marginBottom: "4px" }}>Occupied</div>
                <div style={{ fontSize: "20px", fontWeight: "700", fontFamily: "var(--font2)", color: "var(--accent)" }}>
                  {tables.occupied || 0}/{tables.total || 0}
                </div>
              </div>
              <div style={{ background: "var(--card2)", borderRadius: "var(--radius-md)", padding: "10px", textAlign: "center" }}>
                <div style={{ fontSize: "11px", color: "var(--text2)", marginBottom: "4px" }}>Available</div>
                <div style={{ fontSize: "20px", fontWeight: "700", fontFamily: "var(--font2)", color: "var(--green)" }}>
                  {tables.available || 0}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "14px" }}>
        <div className="card">
          <div className="card-title">
            Recent Orders
            <span className="card-subtitle">Latest {recentOrders?.length || 0}</span>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Table</th>
                <th>Items</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {(recentOrders || []).map((o) => (
                <tr key={o.id}>
                  <td style={{ color: "var(--accent)", fontWeight: "600" }}>#{o.order_number}</td>
                  <td>{o.table_number || o.order_type}</td>
                  <td style={{ color: "var(--text2)" }}>{o.item_count} items</td>
                  <td style={{ fontWeight: "600", fontFamily: "var(--font2)" }}>₹{parseFloat(o.grand_total || 0).toFixed(2)}</td>
                  <td><StatusPill status={o.status} /></td>
                  <td style={{ color: "var(--text3)", fontSize: "12px" }}>
                    {format(new Date(o.created_at), "hh:mm a")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-title">
            Top Items
            <span className="card-subtitle">Today</span>
          </div>
          {topItems.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🍽️</div>
              <div className="empty-state-desc">No orders yet today</div>
            </div>
          ) : (
            topItems.map((item, i) => (
              <div key={item.item_name} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 0", borderBottom: i < topItems.length - 1 ? "1px solid var(--border)" : "none" }}>
                <div style={{
                  width: "26px", height: "26px", borderRadius: "6px",
                  background: `${CHART_COLORS[i % CHART_COLORS.length]}20`,
                  color: CHART_COLORS[i % CHART_COLORS.length],
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "11px", fontWeight: "700", flexShrink: 0,
                }}>
                  {i + 1}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "13px", fontWeight: "500", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {item.item_name}
                  </div>
                </div>
                <div style={{ fontSize: "13px", fontWeight: "700", fontFamily: "var(--font2)", color: "var(--accent)", flexShrink: 0 }}>
                  ×{item.qty}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
