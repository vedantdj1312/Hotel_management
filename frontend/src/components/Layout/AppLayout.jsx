import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useUIStore, useAuthStore } from "../../store";
import toast from "react-hot-toast";

const NAV_ITEMS = [
  { path: "dashboard", icon: "📊", label: "Dashboard" },
  { path: "pos", icon: "🧾", label: "Billing / POS" },
  { path: "tables", icon: "🍽️", label: "Tables", badge: null },
  { path: "kot", icon: "👨‍🍳", label: "Kitchen / KOT", badge: "5" },
  { path: "orders", icon: "📋", label: "Orders" },
  { path: "menu", icon: "🍕", label: "Menu Management" },
  { path: "inventory", icon: "📦", label: "Inventory" },
  { path: "reports", icon: "📈", label: "Reports" },
  { path: "customers", icon: "👥", label: "Customers" },
];

const PAGE_TITLES = {
  dashboard: "Dashboard",
  pos: "Billing / POS",
  tables: "Table Management",
  kot: "Kitchen Order Tickets",
  orders: "Orders",
  menu: "Menu Management",
  inventory: "Inventory",
  reports: "Reports & Analytics",
  customers: "Customer Management",
  settings: "Settings",
};

export default function AppLayout() {
  const { sidebarOpen, toggleSidebar } = useUIStore();
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  const activePage = location.pathname.replace("/", "") || "dashboard";
  const title = PAGE_TITLES[activePage] || "RestoPOS";

  const handleLogout = () => {
    logout();
    toast.success("Logged out");
    navigate("/login");
  };

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <nav className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-logo">
          <div className="logo-icon">RP</div>
          <span className="logo-text">RestoPOS</span>
        </div>

        <div style={{ overflowY: "auto", flex: 1, paddingTop: "8px" }}>
          <div className="nav-section-label">Main</div>
          {NAV_ITEMS.slice(0, 5).map((item) => (
            <div
              key={item.path}
              className={`nav-item ${activePage === item.path ? "active" : ""}`}
              onClick={() => navigate(`/${item.path}`)}
              title={!sidebarOpen ? item.label : undefined}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
              {item.badge && <span className="nav-badge">{item.badge}</span>}
            </div>
          ))}

          <div className="nav-section-label">Management</div>
          {NAV_ITEMS.slice(5).map((item) => (
            <div
              key={item.path}
              className={`nav-item ${activePage === item.path ? "active" : ""}`}
              onClick={() => navigate(`/${item.path}`)}
              title={!sidebarOpen ? item.label : undefined}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </div>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div
            className={`nav-item ${activePage === "settings" ? "active" : ""}`}
            onClick={() => navigate("/settings")}
            title={!sidebarOpen ? "Settings" : undefined}
          >
            <span className="nav-icon">⚙️</span>
            <span className="nav-label">Settings</span>
          </div>
          <div
            className="nav-item"
            onClick={handleLogout}
            title={!sidebarOpen ? "Logout" : undefined}
          >
            <span className="nav-icon">🚪</span>
            <span className="nav-label">Logout</span>
          </div>
        </div>
      </nav>

      {/* Main area */}
      <div className="main-area">
        <header className="topbar">
          <button className="topbar-toggle" onClick={toggleSidebar}>
            ☰
          </button>
          <span className="topbar-title">{title}</span>

          <div className="topbar-right">
            <div className="icon-btn" title="Search">🔍</div>
            <div className="icon-btn" title="Notifications">
              🔔
              <span className="notif-dot">3</span>
            </div>
            <div
              className="avatar"
              title={user?.name}
              style={{ cursor: "pointer" }}
              onClick={() => navigate("/settings")}
            >
              {user?.name?.[0]?.toUpperCase() || "A"}
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
