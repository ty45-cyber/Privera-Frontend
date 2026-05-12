const STATUS_CONFIG = {
  OPEN:      { color: "#aaff00", label: "OPEN" },
  SCORING:   { color: "#ffaa00", label: "SCORING" },
  SETTLED:   { color: "#4499ff", label: "SETTLED" },
  CANCELLED: { color: "#ff3b3b", label: "CANCELLED" },
  PENDING:   { color: "rgba(232,234,237,0.35)", label: "PENDING" },
};

export default function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.PENDING;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      fontSize: 10, letterSpacing: "0.12em",
      border: `1px solid ${cfg.color}40`,
      color: cfg.color,
      padding: "3px 8px",
      borderRadius: "2px",
    }}>
      <span style={{
        width: 5, height: 5, borderRadius: "50%",
        background: cfg.color,
        ...(status === "OPEN" ? { animation: "pulse-dot 1.4s ease-in-out infinite" } : {}),
      }} />
      {cfg.label}
    </span>
  );
}