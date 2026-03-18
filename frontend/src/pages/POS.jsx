import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { menuApi, ordersApi, tablesApi } from "../api";
import { useCartStore } from "../store";
import toast from "react-hot-toast";

function VegDot({ isVeg }) {
  return isVeg ? <span className="veg-dot" /> : <span className="nonveg-dot" />;
}

export default function POS() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [showPayment, setShowPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [amountPaid, setAmountPaid] = useState("");

  const queryClient = useQueryClient();
  const cart = useCartStore();

  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: menuApi.getCategories });
  const { data: items = [] } = useQuery({ queryKey: ["menu-items"], queryFn: () => menuApi.getItems({}) });
  const { data: tables = [] } = useQuery({ queryKey: ["tables"], queryFn: tablesApi.getAll });

  const createOrder = useMutation({
    mutationFn: (data) => ordersApi.create(data),
    onSuccess: () => {
      toast.success("Order placed & KOT sent to kitchen! 🍳");
      cart.clearCart();
      setShowPayment(false);
      queryClient.invalidateQueries(["orders"]);
      queryClient.invalidateQueries(["tables"]);
    },
    onError: (err) => toast.error(err.response?.data?.error || "Order failed"),
  });

  const filteredItems = items.filter((item) => {
    const catMatch = activeCategory === "all" || item.category_id === activeCategory;
    const searchMatch = !search || item.name.toLowerCase().includes(search.toLowerCase());
    return catMatch && searchMatch && item.is_available;
  });

  const subtotal = cart.getSubtotal();
  const cgst = cart.getCGST();
  const sgst = cart.getSGST();
  const total = cart.getTotal();
  const change = parseFloat(amountPaid || 0) - total;

  const handlePlaceOrder = () => {
    if (!cart.items.length) return toast.error("Add items to cart first");
    createOrder.mutate({
      table_id: cart.tableId,
      order_type: cart.orderType,
      pax: cart.pax,
      customer_id: cart.customerId,
      notes: cart.notes,
      items: cart.items.map((i) => ({
        item_id: i.id,
        item_name: i.name,
        quantity: i.qty,
        unit_price: i.price,
        addons: [],
      })),
    });
  };

  const availableTables = tables.filter((t) => t.status === "available" || t.status === "occupied");

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "0", height: "calc(100vh - var(--topbar-h) - 40px)", overflow: "hidden" }}>
      {/* LEFT — Menu */}
      <div style={{ overflow: "hidden", display: "flex", flexDirection: "column", paddingRight: "14px" }}>
        {/* Search */}
        <div className="search-wrap" style={{ marginBottom: "12px", flexShrink: 0 }}>
          <span className="search-icon">🔍</span>
          <input
            className="form-input"
            style={{ paddingLeft: "34px" }}
            placeholder="Search menu items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Category tabs */}
        <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "10px", flexShrink: 0 }}>
          <div
            className={`pill ${activeCategory === "all" ? "pill-accent" : ""}`}
            style={{ cursor: "pointer", border: "1px solid var(--border)", padding: "6px 14px", borderRadius: "20px", fontSize: "12px", fontWeight: "500", background: activeCategory === "all" ? "var(--accent-muted)" : "var(--card)", color: activeCategory === "all" ? "var(--accent)" : "var(--text2)", flexShrink: 0 }}
            onClick={() => setActiveCategory("all")}
          >
            All
          </div>
          {categories.map((cat) => (
            <div
              key={cat.id}
              style={{ cursor: "pointer", border: "1px solid var(--border)", padding: "6px 14px", borderRadius: "20px", fontSize: "12px", fontWeight: "500", background: activeCategory === cat.id ? "var(--accent-muted)" : "var(--card)", color: activeCategory === cat.id ? "var(--accent)" : "var(--text2)", flexShrink: 0, whiteSpace: "nowrap" }}
              onClick={() => setActiveCategory(cat.id)}
            >
              {cat.name} <span style={{ opacity: 0.6 }}>({cat.item_count})</span>
            </div>
          ))}
        </div>

        {/* Menu grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "10px", overflowY: "auto", flex: 1, paddingRight: "4px" }}>
          {filteredItems.map((item) => (
            <div
              key={item.id}
              onClick={() => cart.addItem(item)}
              style={{
                background: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: "10px",
                padding: "12px",
                cursor: "pointer",
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.background = "var(--card2)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.background = "var(--card)"; }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "6px" }}>
                <VegDot isVeg={item.is_veg} />
                <span style={{ fontSize: "10px", color: "var(--text3)" }}>{item.category_name}</span>
              </div>
              <div style={{ fontSize: "13px", fontWeight: "500", marginBottom: "6px", lineHeight: "1.3" }}>{item.name}</div>
              <div style={{ fontSize: "15px", fontWeight: "700", color: "var(--accent)", fontFamily: "var(--font2)" }}>₹{item.price}</div>
              {item.prep_time_minutes && (
                <div style={{ fontSize: "10px", color: "var(--text3)", marginTop: "4px" }}>⏱ {item.prep_time_minutes} min</div>
              )}
            </div>
          ))}
          {filteredItems.length === 0 && (
            <div className="empty-state" style={{ gridColumn: "1/-1" }}>
              <div className="empty-state-icon">🔍</div>
              <div className="empty-state-title">No items found</div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT — Cart */}
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Cart header */}
        <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
            <div>
              <div style={{ fontFamily: "var(--font2)", fontWeight: "600", fontSize: "15px" }}>Current Order</div>
              <div style={{ fontSize: "11px", color: "var(--text2)", marginTop: "2px" }}>
                {cart.items.length} item{cart.items.length !== 1 ? "s" : ""}
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={cart.clearCart}>Clear</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            <select
              className="form-input"
              value={cart.tableId || ""}
              onChange={(e) => {
                const t = tables.find((t) => t.id === parseInt(e.target.value));
                cart.setTable(e.target.value ? parseInt(e.target.value) : null, t?.table_number || "");
              }}
            >
              <option value="">Takeaway</option>
              {availableTables.map((t) => (
                <option key={t.id} value={t.id}>{t.table_number} ({t.status})</option>
              ))}
            </select>
            <select className="form-input" value={cart.orderType} onChange={(e) => cart.setOrderType(e.target.value)}>
              <option value="dine_in">Dine-in</option>
              <option value="takeaway">Takeaway</option>
              <option value="delivery">Delivery</option>
            </select>
          </div>
        </div>

        {/* Cart items */}
        <div style={{ flex: 1, overflowY: "auto", padding: "10px 14px" }}>
          {cart.items.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🛒</div>
              <div className="empty-state-title">Cart is empty</div>
              <div className="empty-state-desc">Tap items from the menu to add</div>
            </div>
          ) : (
            cart.items.map((item) => (
              <div key={item.cartId} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "9px 0", borderBottom: "1px solid rgba(30,42,58,0.4)" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "13px", fontWeight: "500", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.name}</div>
                  <div style={{ fontSize: "11px", color: "var(--text3)" }}>₹{item.price} each</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
                  <button
                    onClick={() => cart.updateQty(item.id, -1)}
                    style={{ width: "24px", height: "24px", borderRadius: "6px", background: "var(--card2)", border: "1px solid var(--border)", color: "var(--text)", cursor: "pointer", fontSize: "15px", display: "flex", alignItems: "center", justifyContent: "center" }}
                  >−</button>
                  <span style={{ fontSize: "13px", fontWeight: "700", minWidth: "20px", textAlign: "center" }}>{item.qty}</span>
                  <button
                    onClick={() => cart.updateQty(item.id, 1)}
                    style={{ width: "24px", height: "24px", borderRadius: "6px", background: "var(--card2)", border: "1px solid var(--border)", color: "var(--text)", cursor: "pointer", fontSize: "15px", display: "flex", alignItems: "center", justifyContent: "center" }}
                  >+</button>
                </div>
                <div style={{ fontSize: "13px", fontWeight: "700", fontFamily: "var(--font2)", minWidth: "56px", textAlign: "right", flexShrink: 0 }}>
                  ₹{(item.price * item.qty).toFixed(2)}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Bill summary */}
        <div style={{ padding: "14px 16px", borderTop: "1px solid var(--border)" }}>
          {[
            ["Subtotal", `₹${subtotal.toFixed(2)}`],
            ["CGST (2.5%)", `₹${cgst.toFixed(2)}`],
            ["SGST (2.5%)", `₹${sgst.toFixed(2)}`],
          ].map(([label, val]) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "var(--text2)", marginBottom: "5px" }}>
              <span>{label}</span><span>{val}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "16px", fontWeight: "700", fontFamily: "var(--font2)", borderTop: "1px solid var(--border)", paddingTop: "10px", marginTop: "6px" }}>
            <span>Grand Total</span><span style={{ color: "var(--accent)" }}>₹{total.toFixed(2)}</span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "12px" }}>
            <button className="btn btn-outline btn-sm" onClick={() => {
              if (!cart.items.length) return toast.error("Add items first");
              toast.success("KOT sent to kitchen! 🍳");
            }}>
              🧾 Send KOT
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => {
              if (!cart.items.length) return toast.error("Add items first");
              setShowPayment(true);
            }}>
              💳 Pay
            </button>
          </div>
          <button className="btn btn-success btn-full" style={{ marginTop: "8px" }} onClick={handlePlaceOrder} disabled={createOrder.isPending}>
            {createOrder.isPending ? "Placing..." : "✅ Place Order"}
          </button>
        </div>
      </div>

      {/* Payment Modal */}
      {showPayment && (
        <div className="modal-overlay" onClick={() => setShowPayment(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Collect Payment</div>
              <button className="modal-close" onClick={() => setShowPayment(false)}>✕</button>
            </div>
            <div style={{ background: "var(--card2)", borderRadius: "var(--radius-md)", padding: "16px", marginBottom: "16px", textAlign: "center" }}>
              <div style={{ fontSize: "12px", color: "var(--text2)", marginBottom: "6px" }}>Grand Total</div>
              <div style={{ fontSize: "32px", fontWeight: "700", fontFamily: "var(--font2)", color: "var(--accent)" }}>₹{total.toFixed(2)}</div>
            </div>
            <div className="form-group" style={{ marginBottom: "14px" }}>
              <label className="form-label">Payment Method</label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
                {["cash", "card", "upi"].map((m) => (
                  <button
                    key={m}
                    className={`btn ${paymentMethod === m ? "btn-primary" : "btn-ghost"}`}
                    onClick={() => setPaymentMethod(m)}
                  >
                    {m === "cash" ? "💵 Cash" : m === "card" ? "💳 Card" : "📱 UPI"}
                  </button>
                ))}
              </div>
            </div>
            {paymentMethod === "cash" && (
              <div className="form-group" style={{ marginBottom: "14px" }}>
                <label className="form-label">Amount Received</label>
                <input
                  className="form-input"
                  type="number"
                  placeholder={total.toFixed(2)}
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                />
                {amountPaid && (
                  <div style={{ marginTop: "8px", padding: "10px", background: change >= 0 ? "var(--green-muted)" : "var(--red-muted)", borderRadius: "8px", textAlign: "center" }}>
                    <span style={{ fontSize: "13px", color: change >= 0 ? "var(--green)" : "var(--red)", fontWeight: "600" }}>
                      {change >= 0 ? `Change: ₹${change.toFixed(2)}` : `Short: ₹${Math.abs(change).toFixed(2)}`}
                    </span>
                  </div>
                )}
              </div>
            )}
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowPayment(false)}>Cancel</button>
              <button className="btn btn-success" onClick={() => {
                handlePlaceOrder();
                setShowPayment(false);
              }}>
                ✅ Confirm Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
