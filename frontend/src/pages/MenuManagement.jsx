import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { menuApi } from "../api";
import toast from "react-hot-toast";

export default function MenuManagement() {
  const [activeCategory, setActiveCategory] = useState(null);
  const [showAddItem, setShowAddItem] = useState(false);
  const [form, setForm] = useState({ name: "", price: "", description: "", is_veg: true, category_id: "", prep_time_minutes: 15 });
  const queryClient = useQueryClient();

  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: menuApi.getCategories });
  const { data: allItems = [] } = useQuery({ queryKey: ["menu-items"], queryFn: () => menuApi.getItems({}) });

  const items = activeCategory ? allItems.filter((i) => i.category_id === activeCategory) : allItems;

  const toggleItem = useMutation({
    mutationFn: (id) => menuApi.toggleItem(id),
    onSuccess: () => queryClient.invalidateQueries(["menu-items"]),
  });
  const deleteItem = useMutation({
    mutationFn: (id) => menuApi.deleteItem(id),
    onSuccess: () => { queryClient.invalidateQueries(["menu-items"]); toast.success("Item deleted"); },
  });
  const createItem = useMutation({
    mutationFn: (data) => menuApi.createItem(data),
    onSuccess: () => {
      queryClient.invalidateQueries(["menu-items"]);
      queryClient.invalidateQueries(["categories"]);
      toast.success("Item added!");
      setShowAddItem(false);
      setForm({ name: "", price: "", description: "", is_veg: true, category_id: "", prep_time_minutes: 15 });
    },
    onError: (err) => toast.error(err.response?.data?.error || "Failed"),
  });

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Menu Management</div>
        <button className="btn btn-primary" onClick={() => setShowAddItem(true)}>+ Add Item</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: "14px", minHeight: "500px" }}>
        {/* Category list */}
        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
          <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", fontWeight: "600", fontSize: "14px" }}>
            Categories
          </div>
          <div
            style={{ padding: "10px 16px", fontSize: "13px", cursor: "pointer", borderLeft: `3px solid ${!activeCategory ? "var(--accent)" : "transparent"}`, background: !activeCategory ? "var(--accent-muted)" : "transparent", color: !activeCategory ? "var(--accent)" : "var(--text2)", display: "flex", justifyContent: "space-between", alignItems: "center" }}
            onClick={() => setActiveCategory(null)}
          >
            <span>All Items</span>
            <span style={{ background: "var(--card2)", padding: "1px 8px", borderRadius: "10px", fontSize: "11px", color: "var(--text2)" }}>{allItems.length}</span>
          </div>
          {categories.map((cat) => (
            <div
              key={cat.id}
              style={{ padding: "10px 16px", fontSize: "13px", cursor: "pointer", borderLeft: `3px solid ${activeCategory === cat.id ? "var(--accent)" : "transparent"}`, background: activeCategory === cat.id ? "var(--accent-muted)" : "transparent", color: activeCategory === cat.id ? "var(--accent)" : "var(--text2)", display: "flex", justifyContent: "space-between", alignItems: "center" }}
              onClick={() => setActiveCategory(cat.id)}
            >
              <span>{cat.name}</span>
              <span style={{ background: "var(--card2)", padding: "1px 8px", borderRadius: "10px", fontSize: "11px", color: "var(--text2)" }}>{cat.item_count}</span>
            </div>
          ))}
        </div>

        {/* Items table */}
        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontWeight: "600", fontSize: "14px" }}>
              {activeCategory ? categories.find((c) => c.id === activeCategory)?.name : "All Items"}
              <span style={{ fontSize: "12px", color: "var(--text2)", fontWeight: "400", marginLeft: "8px" }}>({items.length} items)</span>
            </span>
          </div>
          <div style={{ overflow: "auto", flex: 1 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: "30px" }}>Type</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Prep Time</th>
                  <th>Available</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.is_veg ? <span className="veg-dot" /> : <span className="nonveg-dot" />}</td>
                    <td>
                      <div style={{ fontWeight: "500" }}>{item.name}</div>
                      {item.description && <div style={{ fontSize: "11px", color: "var(--text3)" }}>{item.description.slice(0, 50)}...</div>}
                    </td>
                    <td style={{ color: "var(--text2)", fontSize: "12px" }}>{item.category_name}</td>
                    <td style={{ fontWeight: "700", fontFamily: "var(--font2)", color: "var(--accent)" }}>₹{item.price}</td>
                    <td style={{ color: "var(--text2)", fontSize: "12px" }}>{item.prep_time_minutes}m</td>
                    <td>
                      <div
                        className={`toggle ${item.is_available ? "on" : ""}`}
                        onClick={() => toggleItem.mutate(item.id)}
                      />
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button className="btn btn-ghost btn-sm" style={{ fontSize: "11px", padding: "4px 10px" }} onClick={() => toast("Edit coming soon!")}>Edit</button>
                        <button
                          className="btn btn-sm"
                          style={{ fontSize: "11px", padding: "4px 10px", background: "var(--red-muted)", color: "var(--red)", border: "none" }}
                          onClick={() => {
                            if (confirm(`Delete ${item.name}?`)) deleteItem.mutate(item.id);
                          }}
                        >Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Item Modal */}
      {showAddItem && (
        <div className="modal-overlay" onClick={() => setShowAddItem(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Add Menu Item</div>
              <button className="modal-close" onClick={() => setShowAddItem(false)}>✕</button>
            </div>
            <div className="grid-2">
              <div className="form-group col-span-2">
                <label className="form-label">Item Name *</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Paneer Tikka" />
              </div>
              <div className="form-group">
                <label className="form-label">Price (₹) *</label>
                <input className="form-input" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="0.00" />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select className="form-input" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                  <option value="">Select category</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Prep Time (min)</label>
                <input className="form-input" type="number" value={form.prep_time_minutes} onChange={(e) => setForm({ ...form, prep_time_minutes: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button className={`btn btn-sm ${form.is_veg ? "btn-success" : "btn-ghost"}`} onClick={() => setForm({ ...form, is_veg: true })}>🟢 Veg</button>
                  <button className={`btn btn-sm ${!form.is_veg ? "btn-danger" : "btn-ghost"}`} onClick={() => setForm({ ...form, is_veg: false })}>🔴 Non-Veg</button>
                </div>
              </div>
              <div className="form-group col-span-2">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowAddItem(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                disabled={createItem.isPending || !form.name || !form.price || !form.category_id}
                onClick={() => createItem.mutate({ ...form, price: parseFloat(form.price) })}
              >
                {createItem.isPending ? "Adding..." : "Add Item"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
