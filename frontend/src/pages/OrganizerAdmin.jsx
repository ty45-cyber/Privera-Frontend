import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/auth";
import { api } from "@/lib/api";
import WalletConnect from "@/components/WalletConnect";
import StatusBadge from "@/components/StatusBadge";
import TxLink from "@/components/TxLink";
import toast from "react-hot-toast";

export default function OrganizerAdmin() {
  const { id } = useParams();
  const navigate = useNavigate();
  const wallet = useAuthStore((s) => s.wallet);

  const [round, setRound]         = useState(null);
  const [judges, setJudges]       = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [newJudge, setNewJudge]   = useState("");
  const [loading, setLoading]     = useState(true);
  const [busy, setBusy]           = useState("");

  if (!wallet) return <WalletConnect message="Connect your organizer wallet to manage this round." />;

  useEffect(() => { fetchAll(); }, [id]);

  async function fetchAll() {
    setLoading(true);
    try {
      const [r, j, a] = await Promise.all([
        api.get(`/rounds/${id}`),
        api.get(`/rounds/${id}/judges/`),
        api.get(`/rounds/${id}/applicants/`),
      ]);
      setRound(r); setJudges(j); setApplicants(a);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function addJudge() {
    if (!newJudge.startsWith("0x") || newJudge.length !== 42) {
      toast.error("Invalid wallet address");
      return;
    }
    setBusy("add-judge");
    try {
      // For demo: client sends addJudge on-chain themselves and posts tx hash
      // In full build: backend relays it via BlockchainService
      const { getSigner } = await import("@/lib/wallet");
      const { ethers } = await import("ethers");
      const ROUND_ABI = ["function addJudge(uint256 roundId, address judge) external"];
      const signer = await getSigner();
      const contract = new ethers.Contract(
        import.meta.env.VITE_ROUND_CONTRACT_ADDRESS,
        ROUND_ABI, signer,
      );
      const tx = await contract.addJudge(id, newJudge);
      const receipt = await tx.wait();

      await api.post(`/rounds/${id}/judges/`, {
        judge_address: newJudge,
        add_tx_hash: receipt.hash,
      });

      toast.success("Judge added");
      setNewJudge("");
      await fetchAll();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy("");
    }
  }

  async function startScoring() {
    setBusy("start-scoring");
    try {
      await api.post(`/rounds/${id}/start-scoring`);
      toast.success("Scoring phase started");
      await fetchAll();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy("");
    }
  }

  async function settleRound() {
    if (!confirm("Trigger FHE decryption and execute payouts? This cannot be undone.")) return;
    setBusy("settle");
    try {
      await api.post(`/rounds/${id}/settle`);
      toast.success("Settlement initiated — payouts processing in background");
      setTimeout(fetchAll, 5000);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy("");
    }
  }

  if (loading) return <p className="text-2" style={{ padding: 40 }}>Loading…</p>;
  if (!round)  return <p className="text-2">Round not found.</p>;

  const isOrganizer = wallet.toLowerCase() === round.organizer_address.toLowerCase();
  if (!isOrganizer) {
    return (
      <div className="panel" style={{ maxWidth: 400, margin: "80px auto", textAlign: "center" }}>
        <p className="text-2">You are not the organizer of this round.</p>
      </div>
    );
  }

  return (
    <div className="fade-up">
      <button onClick={() => navigate(`/rounds/${id}`)}
        className="text-3" style={{ background: "none", border: "none", marginBottom: 24, fontSize: 11, letterSpacing: "0.1em" }}>
        ← BACK TO ROUND
      </button>

      <div style={{ marginBottom: 32 }}>
        <div className="label" style={{ marginBottom: 8 }}>ROUND #{id} — ORGANIZER ADMIN</div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <h1 style={{ fontFamily: "var(--display)", fontSize: 24, fontWeight: 900 }}>{round.title}</h1>
          <StatusBadge status={round.status} />
        </div>
      </div>

      {/* Phase controls */}
      <div className="panel" style={{ marginBottom: 24 }}>
        <div className="label" style={{ marginBottom: 16 }}>ROUND CONTROLS</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {round.status === "OPEN" && (
            <button className="btn btn--primary"
              disabled={busy === "start-scoring"}
              onClick={startScoring}>
              {busy === "start-scoring" ? "PROCESSING…" : "START SCORING PHASE"}
            </button>
          )}
          {round.status === "SCORING" && (
            <button className="btn btn--primary"
              disabled={busy === "settle"}
              onClick={settleRound}
              style={{ background: "var(--amber)", borderColor: "var(--amber)", color: "#070809" }}>
              {busy === "settle" ? "SETTLING…" : "⚡ TRIGGER SETTLEMENT"}
            </button>
          )}
          {round.status === "SETTLED" && (
            <div style={{ color: "var(--acid)", fontSize: 12 }}>
              ✓ ROUND SETTLED — <TxLink hash={round.settle_tx_hash} />
            </div>
          )}
          {round.status === "CANCELLED" && (
            <span className="tag" style={{ borderColor: "rgba(255,59,59,0.3)", color: "var(--red)" }}>
              CANCELLED
            </span>
          )}
        </div>
      </div>

      {/* Judges */}
      <div className="panel" style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div className="label" style={{ margin: 0 }}>JUDGES ({judges.length})</div>
        </div>

        {["OPEN", "SCORING"].includes(round.status) && (
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <input className="input" placeholder="0x judge wallet address"
              value={newJudge} onChange={(e) => setNewJudge(e.target.value)}
              style={{ flex: 1 }} />
            <button className="btn btn--primary"
              disabled={busy === "add-judge"}
              onClick={addJudge}>
              {busy === "add-judge" ? "…" : "ADD JUDGE"}
            </button>
          </div>
        )}

        {judges.length === 0 ? (
          <p className="text-3" style={{ fontSize: 12 }}>No judges added yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {judges.map((j) => (
              <div key={j.id} style={{
                display: "flex", justifyContent: "space-between",
                padding: "10px 0", borderBottom: "1px solid var(--border)",
              }}>
                <span style={{ fontSize: 12 }}>{j.wallet_address}</span>
                <span className="tag" style={{ fontSize: 10 }}>
                  {j.is_active ? "ACTIVE" : "INACTIVE"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Applicants */}
      <div className="panel">
        <div className="label" style={{ marginBottom: 16 }}>
          APPLICANTS ({applicants.length} / {round.max_applicants})
        </div>

        {applicants.length === 0 ? (
          <p className="text-3" style={{ fontSize: 12 }}>No applicants yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
            {applicants.map((a) => (
              <div key={a.id} style={{
                display: "grid",
                gridTemplateColumns: "1fr 100px 100px 80px",
                gap: 16, padding: "10px 0",
                borderBottom: "1px solid var(--border)",
                fontSize: 12, alignItems: "center",
              }}>
                <span className="text-2">{a.wallet_address.slice(0, 10)}…{a.wallet_address.slice(-6)}</span>
                <span className="tag" style={{
                  fontSize: 10,
                  ...(a.is_profile_submitted ? { borderColor: "rgba(170,255,0,0.25)", color: "var(--acid)" } : {}),
                }}>
                  {a.is_profile_submitted ? "SUBMITTED" : "REGISTERED"}
                </span>
                <span className="tag" style={{
                  fontSize: 10,
                  ...(a.is_winner ? { borderColor: "rgba(170,255,0,0.4)", color: "var(--acid)" } : {}),
                }}>
                  {a.is_winner ? "🏆 WINNER" : "—"}
                </span>
                {a.payout_amount_wei ? (
                  <span style={{ fontSize: 11, color: "var(--acid)" }}>
                    {(Number(BigInt(a.payout_amount_wei)) / 1e18).toFixed(4)} ETH
                  </span>
                ) : <span />}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}