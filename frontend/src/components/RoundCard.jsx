import { useNavigate } from "react-router-dom";
import StatusBadge from "./StatusBadge";

export default function RoundCard({ round }) {
  const navigate = useNavigate();
  const pot = formatEth(round.total_prize_pot_wei);
  const deadline = new Date(round.submission_deadline).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
  });

  return (
    <div
      className="panel"
      onClick={() => navigate(`/rounds/${round.id}`)}
      style={{
        cursor: "pointer",
        transition: "var(--transition)",
        display: "flex", flexDirection: "column", gap: 16,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = "rgba(170,255,0,0.25)";
        e.currentTarget.style.background = "rgba(170,255,0,0.02)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = "var(--border)";
        e.currentTarget.style.background = "var(--surface)";
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <StatusBadge status={round.status} />
        <span className="text-3" style={{ fontSize: 11 }}>#{round.id}</span>
      </div>

      <div>
        <h3 style={{
          fontFamily: "var(--display)", fontSize: 14, fontWeight: 700,
          letterSpacing: 0.5, marginBottom: 6,
        }}>{round.title}</h3>
        <p className="text-2" style={{ fontSize: 12, lineHeight: 1.6, display: "-webkit-box",
          WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {round.description}
        </p>
      </div>

      <hr className="divider" style={{ margin: "4px 0" }} />

      <div style={{ display: "flex", gap: 24 }}>
        <Stat label="PRIZE POT" value={`${pot} ETH`} accent />
        <Stat label="APPLICANTS" value={`${round.applicant_count}/${round.max_applicants}`} />
        <Stat label="DEADLINE" value={deadline} />
      </div>
    </div>
  );
}

function Stat({ label, value, accent }) {
  return (
    <div>
      <div className="label" style={{ marginBottom: 2 }}>{label}</div>
      <div style={{
        fontSize: 13, fontWeight: 500,
        color: accent ? "var(--acid)" : "var(--text-1)",
      }}>{value}</div>
    </div>
  );
}

function formatEth(wei) {
  if (!wei) return "0";
  return (Number(BigInt(wei)) / 1e18).toFixed(4);
}