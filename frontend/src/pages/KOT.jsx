import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { kotApi } from "../api";
import { formatDistanceToNow } from "date-fns";
import toast from "react-hot-toast";

const KOT_STATUS_NEXT = {
  pending: "preparing",
  preparing: "ready",
  ready: "served",
};
const KOT_STATUS_LABELS = {
  pending: { label: "Pending", color: "var(--blue)" },
  preparing: { label: "Preparing", color: "var(--yellow)" },
  ready: { label: "Ready", color: "var(--green)" },
  served: { label: "Served", color: "var(--text3)" },
};

function TimerBadge({ createdAt }) {
  const mins = Math.floor((Date.now() - new Date(createdAt)) / 60000);
  const color = mins >= 20 ? "var(--red)" : mins >= 10 ? "var(--yellow)" : "var(--green)";
  const bg = mins >= 20 ? "var(--red-muted)" : mins >= 10 ? "var(--yellow-muted)" : "var(--green-muted)";
  return (
    <span style={{ background: bg, color, padding: "3px 10px", borderRadius: "20px", fontSize: "11px", fontWeight: "600" }}>
      ⏱ {mins}m ago
    </span>
  );
}

export default function KOT() {
  const queryClient = useQueryClient();
  const { data: kots = [], isLoading } = useQuery({
    queryKey: ["kot"],
    queryFn: kotApi.getAll,
    refetchInterval: 10_000,
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => kotApi.updateStatus(id, status),
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries(["kot"]);
      toast.success(`KOT marked as ${status}`);
    },
  });

  const grouped = {
    pending: kots.filter((k) => k.status === "pending"),
    preparing: kots.filter((k) => k.status === "preparing"),
    ready: kots.filter((k) => k.status === "ready"),
  };

  if (isLoading) return <div className="loading-center"><div className="spinner" />Loading KOTs...</div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Kitchen Display</div>
        <div style={{ display: "flex", gap: "8px" }}>
          {Object.entries(grouped).map(([status, items]) => (
            <div key={status} style={{ background: "var(--card)", border: "1px solid var(--border)", padding: "6px 14px", borderRadius: "20px", fontSize: "12px", color: "var(--text2)" }}>
              <span style={{ color: KOT_STATUS_LABELS[status].color, fontWeight: "700" }}>
                {KOT_STATUS_LABELS[status].label}
              </span>: {items.length}
            </div>
          ))}
        </div>
      </div>

      {kots.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">👨‍🍳</div>
          <div className="empty-state-title">Kitchen is all caught up!</div>
          <div className="empty-state-desc">No pending KOTs right now</div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "14px" }}>
          {kots.map((kot) => {
            const cfg = KOT_STATUS_LABELS[kot.status] || KOT_STATUS_LABELS.pending;
            const nextStatus = KOT_STATUS_NEXT[kot.status];
            const items = Array.isArray(kot.items) ? kot.items.filter(Boolean) : [];
            return (
              <div
                key={kot.id}
                style={{ background: "var(--card)", border: `1px solid ${cfg.color}40`, borderRadius: "var(--radius-lg)", overflow: "hidden" }}
              >
                <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <span style={{ fontFamily: "var(--font2)", fontWeight: "700", fontSize: "16px" }}>
                      {kot.table_number || "T/A"}
                    </span>
                    <span style={{ fontSize: "11px", color: "var(--text2)", marginLeft: "8px" }}>
                      KOT #{kot.kot_number}
                    </span>
                  </div>
                  <TimerBadge createdAt={kot.created_at} />
                </div>
                <div style={{ padding: "12px 14px" }}>
                  {items.length > 0 ? items.map((item, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: i < items.length - 1 ? "1px solid rgba(30,42,58,0.3)" : "none", fontSize: "13px" }}>
                      <span style={{ color: "var(--accent)", fontWeight: "700", marginRight: "8px" }}>×{item.quantity}</span>
                      <span style={{ flex: 1 }}>{item.item_name}</span>
                    </div>
                  )) : (
                    <div style={{ fontSize: "12px", color: "var(--text3)" }}>No items</div>
                  )}
                  {kot.notes && (
                    <div style={{ marginTop: "8px", padding: "6px 10px", background: "var(--yellow-muted)", borderRadius: "6px", fontSize: "11px", color: "var(--yellow)" }}>
                      📝 {kot.notes}
                    </div>
                  )}
                </div>
                <div style={{ padding: "10px 14px", display: "grid", gridTemplateColumns: nextStatus ? "1fr 1fr" : "1fr", gap: "8px" }}>
                  <span className={`pill`} style={{ justifyContent: "center", background: `${cfg.color}18`, color: cfg.color, fontSize: "11px" }}>
                    {cfg.label}
                  </span>
                  {nextStatus && (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => updateStatus.mutate({ id: kot.id, status: nextStatus })}
                      disabled={updateStatus.isPending}
                    >
                      Mark {KOT_STATUS_LABELS[nextStatus].label} →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
