import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { tablesApi } from "../api";
import toast from "react-hot-toast";

const STATUS_CONFIG = {
  available: { label: "Available", color: "var(--green)", border: "var(--green)", bg: "rgba(34,197,94,0.06)" },
  occupied:  { label: "Occupied",  color: "var(--accent)", border: "var(--accent)", bg: "rgba(255,107,53,0.06)" },
  reserved:  { label: "Reserved",  color: "var(--yellow)", border: "var(--yellow)", bg: "rgba(245,158,11,0.06)" },
  dirty:     { label: "Dirty",     color: "var(--red)",    border: "var(--red)",    bg: "rgba(239,68,68,0.06)" },
  blocked:   { label: "Blocked",   color: "var(--text3)",  border: "var(--border)", bg: "var(--card2)" },
};

export default function Tables() {
  const queryClient = useQueryClient();
  const { data: tables = [], isLoading } = useQuery({ queryKey: ["tables"], queryFn: tablesApi.getAll, refetchInterval: 15_000 });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => tablesApi.updateStatus(id, status),
    onSuccess: () => { queryClient.invalidateQueries(["tables"]); toast.success("Table updated"); },
  });

  const grouped = tables.reduce((acc, t) => {
    const s = t.section_name || "Main";
    if (!acc[s]) acc[s] = [];
    acc[s].push(t);
    return acc;
  }, {});

  const counts = {
    available: tables.filter((t) => t.status === "available").length,
    occupied: tables.filter((t) => t.status === "occupied").length,
    reserved: tables.filter((t) => t.status === "reserved").length,
    dirty: tables.filter((t) => t.status === "dirty").length,
  };

  if (isLoading) return <div className="loading-center"><div className="spinner" />Loading tables...</div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Table Management</div>
      </div>

      {/* Legend + stats */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap" }}>
        {Object.entries(STATUS_CONFIG).slice(0, 4).map(([key, cfg]) => (
          <div key={key} style={{ display: "flex", alignItems: "center", gap: "6px", background: "var(--card)", border: "1px solid var(--border)", padding: "6px 14px", borderRadius: "20px" }}>
            <div style={{ width: "8px", height: "8px", borderRadius: "2px", background: cfg.color }} />
            <span style={{ fontSize: "12px", color: "var(--text2)" }}>{cfg.label}</span>
            <span style={{ fontSize: "12px", fontWeight: "700", color: cfg.color }}>{counts[key]}</span>
          </div>
        ))}
      </div>

      {Object.entries(grouped).map(([section, sectionTables]) => (
        <div key={section} style={{ marginBottom: "24px" }}>
          <div style={{ fontSize: "12px", color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: "12px" }}>{section}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: "12px" }}>
            {sectionTables.map((table) => {
              const cfg = STATUS_CONFIG[table.status] || STATUS_CONFIG.available;
              return (
                <div
                  key={table.id}
                  style={{
                    background: cfg.bg,
                    border: `2px solid ${cfg.border}`,
                    borderRadius: "12px",
                    padding: "14px",
                    cursor: "pointer",
                    textAlign: "center",
                    transition: "transform 0.15s",
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = "translateY(-2px)"}
                  onMouseLeave={(e) => e.currentTarget.style.transform = "translateY(0)"}
                  onClick={() => {
                    const next = table.status === "dirty" ? "available" : table.status === "available" ? "occupied" : null;
                    if (next) updateStatus.mutate({ id: table.id, status: next });
                    else toast(`Table ${table.table_number} is ${table.status}`);
                  }}
                >
                  <div style={{ fontFamily: "var(--font2)", fontSize: "22px", fontWeight: "700", marginBottom: "4px" }}>
                    {table.table_number}
                  </div>
                  <div style={{ fontSize: "10px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.5px", color: cfg.color }}>
                    {cfg.label}
                  </div>
                  <div style={{ fontSize: "10px", color: "var(--text3)", marginTop: "4px" }}>
                    👤 {table.capacity}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
