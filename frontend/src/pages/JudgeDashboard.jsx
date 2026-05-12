import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/auth";
import { api } from "@/lib/api";
import { getSigner } from "@/lib/wallet";
import { encryptUint32, ciphertextToHex } from "@/lib/fhe";
import WalletConnect from "@/components/WalletConnect";
import TxLink from "@/components/TxLink";
import toast from "react-hot-toast";
import { ethers } from "ethers";

const SCORING_ABI = [
  "function submitScore(uint256 roundId, address applicant, (bytes data) calldata encScore) external",
];

export default function JudgeDashboard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const wallet = useAuthStore((s) => s.wallet);

  const [applicants, setApplicants]   = useState([]);
  const [myScores, setMyScores]       = useState({});   // applicant_address => score status
  const [scoreInputs, setScoreInputs] = useState({});   // applicant_address => 0-100 string
  const [submitting, setSubmitting]   = useState({});
  const [loading, setLoading]         = useState(true);

  if (!wallet) return <WalletConnect message="Connect your wallet to access the judge dashboard." />;

  useEffect(() => {
    fetchData();
  }, [id]);

  async function fetchData() {
    setLoading(true);
    try {
      const [appList, scoreList] = await Promise.all([
        api.get(`/rounds/${id}/applicants/`),
        api.get(`/rounds/${id}/scores/my-scores`),
      ]);

      setApplicants(appList);

      const scoreMap = {};
      scoreList.forEach((s) => { scoreMap[s.applicant_address] = s; });
      setMyScores(scoreMap);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function submitScore(applicantAddress) {
    const rawScore = parseInt(scoreInputs[applicantAddress] ?? "", 10);
    if (isNaN(rawScore) || rawScore < 0 || rawScore > 100) {
      toast.error("Score must be between 0 and 100");
      return;
    }

    setSubmitting((p) => ({ ...p, [applicantAddress]: true }));
    try {
      const signer = await getSigner();
      const scoringContract = new ethers.Contract(
        import.meta.env.VITE_SCORING_CONTRACT_ADDRESS,
        SCORING_ABI,
        signer,
      );

      // Encrypt score client-side
      toast("Encrypting score…", { icon: "🔐" });
      const encrypted    = await encryptUint32(rawScore);
      const encryptedHex = ciphertextToHex(encrypted);

      // Submit on-chain
      toast("Submitting score tx…", { icon: "⛓" });
      const tx      = await scoringContract.submitScore(id, applicantAddress, { data: encrypted.data });
      const receipt = await tx.wait();

      // Record in backend
      await api.post(`/rounds/${id}/scores/`, {
        applicant_address:   applicantAddress,
        encrypted_score_hex: encryptedHex,
        score_tx_hash:       receipt.hash,
      });

      setMyScores((p) => ({
        ...p,
        [applicantAddress]: { scored: true, score_tx_hash: receipt.hash },
      }));

      toast.success("Score submitted privately");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSubmitting((p) => ({ ...p, [applicantAddress]: false }));
    }
  }

  const totalScored = Object.values(myScores).filter((s) => s.scored).length;
  const progress    = applicants.length > 0 ? (totalScored / applicants.length) * 100 : 0;

  return (
    <div className="fade-up">
      <button onClick={() => navigate(`/rounds/${id}`)}
        className="text-3" style={{ background: "none", border: "none", marginBottom: 24, fontSize: 11, letterSpacing: "0.1em" }}>
        ← BACK TO ROUND
      </button>

      <div style={{ marginBottom: 32 }}>
        <div className="label" style={{ marginBottom: 8 }}>ROUND #{id} — JUDGE DASHBOARD</div>
        <h1 style={{ fontFamily: "var(--display)", fontSize: 28, fontWeight: 900, marginBottom: 10 }}>
          SCORE<br /><span className="acid">APPLICANTS</span>
        </h1>
        <p className="text-2" style={{ lineHeight: 1.7 }}>
          Your scores are encrypted before being submitted. Neither other judges
          nor applicants can see your individual scores.
        </p>
      </div>

      {/* Progress bar */}
      <div className="panel" style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <span className="label" style={{ margin: 0 }}>SCORING PROGRESS</span>
          <span style={{ fontSize: 13, color: "var(--acid)" }}>{totalScored} / {applicants.length}</span>
        </div>
        <div style={{ height: 4, background: "var(--surface-2)", borderRadius: 2 }}>
          <div style={{
            height: "100%", width: `${progress}%`,
            background: progress === 100 ? "var(--acid)" : "var(--blue)",
            borderRadius: 2, transition: "width 0.4s ease",
          }} />
        </div>
      </div>

      {/* Applicant list */}
      {loading ? (
        <p className="text-2">Loading applicants…</p>
      ) : applicants.length === 0 ? (
        <div className="panel" style={{ textAlign: "center", padding: "40px 24px" }}>
          <p className="text-2">No applicants have submitted profiles yet.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {applicants.map((a) => {
            const scored = myScores[a.wallet_address]?.scored;
            const txHash = myScores[a.wallet_address]?.score_tx_hash;
            const isBusy = submitting[a.wallet_address];

            return (
              <div key={a.wallet_address} className="panel"
                style={{
                  display: "flex", justifyContent: "space-between",
                  alignItems: "center", flexWrap: "wrap", gap: 16,
                  ...(scored ? { borderColor: "rgba(170,255,0,0.15)", background: "rgba(170,255,0,0.02)" } : {}),
                }}>
                <div>
                  <div style={{ fontSize: 13, marginBottom: 4 }}>
                    <span className="text-3">APPLICANT </span>
                    {a.wallet_address.slice(0, 8)}…{a.wallet_address.slice(-6)}
                  </div>
                  {scored && (
                    <div style={{ fontSize: 11, color: "var(--acid)" }}>
                      ✓ SCORED — <TxLink hash={txHash} />
                    </div>
                  )}
                </div>

                {scored ? (
                  <span className="tag" style={{ borderColor: "rgba(170,255,0,0.3)", color: "var(--acid)" }}>
                    SCORED
                  </span>
                ) : (
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input
                      type="number" min="0" max="100"
                      placeholder="0–100"
                      className="input"
                      style={{ width: 90 }}
                      value={scoreInputs[a.wallet_address] ?? ""}
                      onChange={(e) => setScoreInputs((p) => ({
                        ...p, [a.wallet_address]: e.target.value,
                      }))}
                    />
                    <button className="btn btn--primary"
                      disabled={isBusy}
                      onClick={() => submitScore(a.wallet_address)}
                      style={{ padding: "10px 16px", fontSize: 11 }}>
                      {isBusy ? "…" : "ENCRYPT + SCORE"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}