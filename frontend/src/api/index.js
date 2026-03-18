import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 15000,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("restpos_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("restpos_token");
      localStorage.removeItem("restpos_user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

// ── Auth ──
export const authApi = {
  login: (data) => api.post("/auth/login", data).then((r) => r.data),
  me: () => api.get("/auth/me").then((r) => r.data),
};

// ── Menu ──
export const menuApi = {
  getCategories: () => api.get("/menu/categories").then((r) => r.data),
  getItems: (params) => api.get("/menu/items", { params }).then((r) => r.data),
  getItem: (id) => api.get(`/menu/items/${id}`).then((r) => r.data),
  createItem: (data) => api.post("/menu/items", data).then((r) => r.data),
  updateItem: (id, data) => api.put(`/menu/items/${id}`, data).then((r) => r.data),
  toggleItem: (id) => api.patch(`/menu/items/${id}/toggle`).then((r) => r.data),
  deleteItem: (id) => api.delete(`/menu/items/${id}`).then((r) => r.data),
};

// ── Orders ──
export const ordersApi = {
  getAll: (params) => api.get("/orders", { params }).then((r) => r.data),
  getById: (id) => api.get(`/orders/${id}`).then((r) => r.data),
  create: (data) => api.post("/orders", data).then((r) => r.data),
  updateStatus: (id, status) => api.patch(`/orders/${id}/status`, { status }).then((r) => r.data),
  settle: (id, data) => api.post(`/orders/${id}/settle`, data).then((r) => r.data),
};

// ── Tables ──
export const tablesApi = {
  getAll: () => api.get("/tables").then((r) => r.data),
  updateStatus: (id, status) => api.patch(`/tables/${id}/status`, { status }).then((r) => r.data),
  create: (data) => api.post("/tables", data).then((r) => r.data),
};

// ── KOT ──
export const kotApi = {
  getAll: (params) => api.get("/kot", { params }).then((r) => r.data),
  updateStatus: (id, status) => api.patch(`/kot/${id}/status`, { status }).then((r) => r.data),
};

// ── Inventory ──
export const inventoryApi = {
  getAll: () => api.get("/inventory").then((r) => r.data),
  create: (data) => api.post("/inventory", data).then((r) => r.data),
  addTransaction: (id, data) => api.post(`/inventory/${id}/transaction`, data).then((r) => r.data),
};

// ── Reports ──
export const reportsApi = {
  getDashboard: () => api.get("/reports/dashboard").then((r) => r.data),
  getSales: (params) => api.get("/reports/sales", { params }).then((r) => r.data),
  getItemwise: (params) => api.get("/reports/items", { params }).then((r) => r.data),
  getPayments: (params) => api.get("/reports/payments", { params }).then((r) => r.data),
  getTax: (params) => api.get("/reports/tax", { params }).then((r) => r.data),
};

// ── Customers ──
export const customersApi = {
  getAll: (params) => api.get("/customers", { params }).then((r) => r.data),
  getById: (id) => api.get(`/customers/${id}`).then((r) => r.data),
  create: (data) => api.post("/customers", data).then((r) => r.data),
  update: (id, data) => api.put(`/customers/${id}`, data).then((r) => r.data),
};

// ── Settings ──
export const settingsApi = {
  get: () => api.get("/settings").then((r) => r.data),
  update: (data) => api.put("/settings", data).then((r) => r.data),
  getUsers: () => api.get("/settings/users").then((r) => r.data),
  createUser: (data) => api.post("/settings/users", data).then((r) => r.data),
};

export default api;
