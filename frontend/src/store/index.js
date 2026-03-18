import { create } from "zustand";
import { persist } from "zustand/middleware";

// ── Auth Store ──
export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      setAuth: (user, token) => {
        localStorage.setItem("restpos_token", token);
        localStorage.setItem("restpos_user", JSON.stringify(user));
        set({ user, token });
      },
      logout: () => {
        localStorage.removeItem("restpos_token");
        localStorage.removeItem("restpos_user");
        set({ user: null, token: null });
      },
    }),
    { name: "restpos_auth", partialize: (s) => ({ user: s.user, token: s.token }) }
  )
);

// ── UI Store ──
export const useUIStore = create((set) => ({
  sidebarOpen: false,
  activePage: "dashboard",
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setPage: (page) => set({ activePage: page }),
}));

// ── Cart / POS Store ──
export const useCartStore = create((set, get) => ({
  items: [],
  tableId: null,
  tableName: "",
  orderType: "dine_in",
  customerId: null,
  pax: 1,
  notes: "",
  discountAmount: 0,

  setTable: (id, name) => set({ tableId: id, tableName: name }),
  setOrderType: (type) => set({ orderType: type }),
  setCustomer: (id) => set({ customerId: id }),
  setPax: (pax) => set({ pax }),
  setNotes: (notes) => set({ notes }),
  setDiscount: (amount) => set({ discountAmount: amount }),

  addItem: (item) => {
    const items = get().items;
    const existing = items.find((i) => i.id === item.id);
    if (existing) {
      set({ items: items.map((i) => i.id === item.id ? { ...i, qty: i.qty + 1 } : i) });
    } else {
      set({ items: [...items, { ...item, qty: 1, cartId: Date.now() }] });
    }
  },
  removeItem: (id) => set({ items: get().items.filter((i) => i.id !== id) }),
  updateQty: (id, delta) => {
    const items = get().items.map((i) =>
      i.id === id ? { ...i, qty: i.qty + delta } : i
    ).filter((i) => i.qty > 0);
    set({ items });
  },
  clearCart: () => set({
    items: [], tableId: null, tableName: "", customerId: null,
    pax: 1, notes: "", discountAmount: 0
  }),

  getSubtotal: () => get().items.reduce((s, i) => s + i.price * i.qty, 0),
  getCGST: (rate = 2.5) => get().getSubtotal() * (rate / 100),
  getSGST: (rate = 2.5) => get().getSubtotal() * (rate / 100),
  getTotal: (cgstRate = 2.5, sgstRate = 2.5) => {
    const sub = get().getSubtotal();
    return sub + sub * (cgstRate / 100) + sub * (sgstRate / 100) - get().discountAmount;
  },
}));
