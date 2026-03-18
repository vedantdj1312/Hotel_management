import { useQuery } from "@tanstack/react-query";
import { inventoryApi } from "../api";

export default function Inventory() {
  const { data: items = [], isLoading } = useQuery({ queryKey: ["inventory"], queryFn: inventoryApi.getAll });

  const lowStock = items.filter((i) => i.current_stock <= i.min_stock && i.current_stock > 0).length;
  const outOfStock = items.filter((i) => i.current_stock === 0).length;
  const totalValue = items.reduce((s, i) => s + parseFloat(i.current_stock || 0) * parseFloat(i.cost_per_unit || 0), 0);

  if (isLoading) return <div className="loading-center"><div className="spinner" />Loading inventory...</div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Inventory</div>
        <button className="btn btn-primary">+ Add Item</button>
      </div>

      <div className="kpi-grid" style={{ marginBottom: "20px" }}>
        <div className="kpi-card blue"><div className="kpi-label">Total Items</div><div className="kpi-value">{items.length}</div></div>
        <div className="kpi-card yellow"><div className="kpi-label">Low Stock</div><div className="kpi-value" style={{ color: "var(--yellow)" }}>{lowStock}</div></div>
        <div className="kpi-card red"><div className="kpi-label">Out of Stock</div><div className="kpi-value" style={{ color: "var(--red)" }}>{outOfStock}</div></div>
        <div className="kpi-card green"><div className="kpi-label">Total Value</div><div className="kpi-value">₹{Math.round(totalValue).toLocaleString("en-IN")}</div></div>
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <table className="data-table">
          <thead>
            <tr><th>Item</th><th>Category</th><th>Unit</th><th>In Stock</th><th>Stock Level</th><th>Min Stock</th><th>Value</th><th>Status</th></tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const pct = item.max_stock > 0 ? Math.min(100, Math.round((item.current_stock / item.max_stock) * 100)) : 0;
              const color = pct < 20 ? "var(--red)" : pct < 50 ? "var(--yellow)" : "var(--green)";
              const status = item.current_stock === 0 ? ["pill-red", "Out of Stock"] :
                             item.current_stock <= item.min_stock ? ["pill-yellow", "Low Stock"] :
                             ["pill-green", "OK"];
              return (
                <tr key={item.id}>
                  <td style={{ fontWeight: "500" }}>{item.name}</td>
                  <td style={{ color: "var(--text2)", fontSize: "12px" }}>{item.category_name}</td>
                  <td style={{ color: "var(--text2)" }}>{item.unit}</td>
                  <td style={{ fontWeight: "700", fontFamily: "var(--font2)" }}>{item.current_stock}</td>
                  <td>
                    <div style={{ height: "6px", background: "var(--card2)", borderRadius: "3px", overflow: "hidden", width: "80px" }}>
                      <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: "3px" }} />
                    </div>
                  </td>
                  <td style={{ color: "var(--text3)" }}>{item.min_stock}</td>
                  <td style={{ fontFamily: "var(--font2)", color: "var(--text2)" }}>₹{(item.current_stock * (item.cost_per_unit || 0)).toLocaleString("en-IN")}</td>
                  <td><span className={`pill ${status[0]}`}>{status[1]}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
