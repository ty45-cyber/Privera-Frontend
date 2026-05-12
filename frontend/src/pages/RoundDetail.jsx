import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import StatusBadge from "@/components/StatusBadge";
import TxLink from "@/components/TxLink";
import toast from "react-hot-toast";

export default function RoundDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const wallet = useAuthStore((s) => s.wallet);
  const [round, setRound] = useState(null);
  const [myApp, setMyApp] = useState(null);
  const [isJudge, setIsJudge] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRound();
  }, [id]);

  useEffect(() => {
    if (round && wallet) {
      checkRoles();
    }
  }, [round, wallet]);

  async function fetchRound() {
    try {
      const data = await api.get(`/rounds/${id}`);
      setRound(data);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function checkRoles() {
    try {
      const [judgeCheck, appCheck] = await Promise.allSettled([
        api.get(`/rounds/${id}/judges/am-i-judge`),
        api.get(`/rounds/${id}/applicants/me`),
      ]);
      if (judgeCheck.status === "fulfilled") setIsJudge(judgeCheck.value.is_judge);
      if (appCheck.status === "fulfilled") setMyApp(appCheck.value);
    } catch (_) {}
  }

  if (loading) return <Skeleton />;
  if (!round) return <p className="text-2">Round not found.</p>;

  const isOrganizer = wallet?.toLowerCase() === round.organizer_address.toLowerCase();
  const pot = (Number(BigInt(round.total_prize_pot_wei)) / 1e18).toFixed(4);

  return (
    <div className="fade-up">
      {/* Breadcrumb */}
      <button onClick={() => navigate("/")} className="text-3"
        style={{ background: "none", border: "none", marginBottom: 24, fontSize: 11, letterSpacing: "0.1em" }}>
        ← ALL ROUNDS
      </button>

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start",
        flexWrap: "wrap", gap: 16, marginBottom: 32 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <StatusBadge status={round.status} />
            <span className="text-3" style={{ fontSize: 11 }}>ROUND #{round.id}</span>
          </div>
          <h1 style={{
            fontFamily: "var(--display)", fontSize: "clamp(22px, 4vw, 36px)",
            fontWeight: 900, letterSpacing: -0.5, marginBottom: 10,
          }}>{round.title}</h1>
          <p className="text-2" style={{ maxWidth: 560, lineHeight: 1.7 }}>{round.description}</p>
        </div>

        {/* CTA block */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 200 }}>
          {isOrganizer && (
            <button className="btn btn--primary"
              onClick={() => navigate(`/rounds/${id}/admin`)}>
              ORGANIZER ADMIN →
            </button>
          )}
          {isJudge && (
            <button className="btn btn--primary"
              onClick={() => navigate(`/rounds/${id}/judge`)}>
              JUDGE DASHBOARD →
            </button>
          )}
          {!myApp && round.status === "OPEN" && wallet && !isOrganizer && !isJudge && (
            <button className="btn btn--primary"
              onClick={() => navigate(`/rounds/${id}/apply`)}>
              APPLY NOW →
            </button>
          )}
          {myApp && (
            <div className="panel panel--lit" style={{ padding: "12px 16px" }}>
              <div className="label">YOUR APPLICATION</div>
              <div style={{ color: myApp.is_winner ? "var(--acid)" : "var(--text-1)", fontWeight: 600 }}>
                {myApp.is_winner ? "🏆 WINNER" : myApp.is_profile_submitted ? "SUBMITTED" : "REGISTERED"}
              </div>
              {myApp.payout_tx_hash && <TxLink hash={myApp.payout_tx_hash} />}
            </div>
          )}
        </div>
      </div>

      {/* Stats grid */}
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
        gap: 1, border: "1px solid var(--border)", marginBottom: 32,
      }}>
        {[
          { label: "PRIZE POT",   value: `${pot} ETH`, accent: true },
          { label: "APPLICANTS",  value: `${round.applicant_count} / ${round.max_applicants}` },
          { label: "WINNERS",     value: round.max_winners },
          { label: "JUDGES",      value: round.judge_count },
          { label: "SUBMIT BY",   value: fmtDate(round.submission_deadline) },
          { label: "SCORE BY",    value: fmtDate(round.scoring_deadline) },
        ].map(({ label, value, accent }) => (
          <div key={label} style={{
            padding: "18px 20px",
            background: "var(--surface)",
            borderRight: "1px solid var(--border)",
          }}>
            <div className="label">{label}</div>
            <div style={{
              fontSize: 16, fontWeight: 600,
              color: accent ? "var(--acid)" : "var(--text-1)",
            }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Criteria */}
      <div className="panel" style={{ marginBottom: 24 }}>
        <div className="label" style={{ marginBottom: 12 }}>SCORING CRITERIA</div>
        <p className="text-2" style={{ lineHeight: 1.8, whiteSpace: "pre-wrap" }}>{round.criteria}</p>
      </div>

      {/* Tx info */}
      <div className="panel">
        <div className="label" style={{ marginBottom: 10 }}>ON-CHAIN INFO</div>
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div>
            <div className="text-3" style={{ fontSize: 10, marginBottom: 2 }}>CHAIN ROUND ID</div>
            <div style={{ fontSize: 13 }}>{round.chain_round_id ?? "—"}</div>
          </div>
          <div>
            <div className="text-3" style={{ fontSize: 10, marginBottom: 2 }}>CREATE TX</div>
            <TxLink hash={round.create_tx_hash} />
          </div>
          <div>
            <div className="text-3" style={{ fontSize: 10, marginBottom: 2 }}>ORGANIZER</div>
            <div style={{ fontSize: 13, color: "var(--text-2)" }}>
              {round.organizer_address.slice(0, 10)}…
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
  });
}

function Skeleton() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, opacity: 0.4 }}>
      {[...Array(4)].map((_, i) => (
        <div key={i} className="panel" style={{ height: i === 0 ? 120 : 60 }} />
      ))}
    </div>
  );
}