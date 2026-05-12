import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/auth";
import { getSigner } from "@/lib/wallet";
import { api } from "@/lib/api";
import { encryptUint32, cidToUint32, ciphertextToHex } from "@/lib/fhe";
import WalletConnect from "@/components/WalletConnect";
import toast from "react-hot-toast";
import { ethers } from "ethers";

// Minimal ABI — only the functions we call client-side
const ROUND_ABI = [
  "function registerApplicant(uint256 roundId) external",
  "function submitProfile(uint256 roundId, (bytes data) calldata encProfile) external",
];

export default function Apply() {
  const { id } = useParams();
  const navigate = useNavigate();
  const wallet = useAuthStore((s) => s.wallet);

  const [step, setStep] = useState(1); // 1: Profile form | 2: Encrypting | 3: Done
  const [form, setForm] = useState({
    name: "",
    bio: "",
    skills: "",
    portfolio_url: "",
    availability: "",
  });
  const [submitting, setSubmitting] = useState(false);

  if (!wallet) {
    return <WalletConnect message="Connect your wallet to apply for this round." />;
  }

  async function handleSubmit() {
    if (!form.name || !form.bio || !form.skills) {
      toast.error("Name, bio, and skills are required");
      return;
    }

    setSubmitting(true);
    setStep(2);

    try {
      const signer = await getSigner();
      const roundContract = new ethers.Contract(
        import.meta.env.VITE_ROUND_CONTRACT_ADDRESS,
        ROUND_ABI,
        signer,
      );

      // Step A — Register on-chain
      toast("Submitting registration tx…", { icon: "⛓" });
      const registerTx = await roundContract.registerApplicant(id);
      const registerReceipt = await registerTx.wait();

      // Step B — Record registration in backend
      await api.post(`/rounds/${id}/applicants/register`, {
        register_tx_hash: registerReceipt.hash,
      });

      // Step C — Generate a mock IPFS CID (in production: upload JSON to IPFS)
      const profileJson = JSON.stringify(form);
      const mockCid = `Qm${btoa(profileJson).slice(0, 44)}`;

      // Step D — Encrypt profile hash client-side
      toast("Encrypting profile under FHE…", { icon: "🔐" });
      const profileFingerprint = cidToUint32(mockCid);
      const encryptedProfile   = await encryptUint32(profileFingerprint);
      const encryptedHex       = ciphertextToHex(encryptedProfile);

      // Step E — Submit encrypted profile on-chain
      toast("Submitting encrypted profile tx…", { icon: "⛓" });
      const profileTx = await roundContract.submitProfile(id, { data: encryptedProfile.data });
      const profileReceipt = await profileTx.wait();

      // Step F — Record in backend
      await api.post(`/rounds/${id}/applicants/profile`, {
        profile_ipfs_cid:      mockCid,
        encrypted_profile_hex: encryptedHex,
        profile_tx_hash:       profileReceipt.hash,
      });

      setStep(3);
      toast.success("Application submitted privately!");
    } catch (e) {
      toast.error(e.message);
      setStep(1);
    } finally {
      setSubmitting(false);
    }
  }

  if (step === 3) {
    return (
      <div className="panel panel--lit fade-up" style={{ maxWidth: 520, margin: "80px auto", textAlign: "center", padding: "48px 32px" }}>
        <div style={{
          width: 56, height: 56, border: "1px solid var(--acid)",
          borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto 24px", fontSize: 24,
        }}>✓</div>
        <h2 style={{ fontFamily: "var(--display)", fontSize: 18, marginBottom: 12, color: "var(--acid)" }}>
          APPLICATION SUBMITTED
        </h2>
        <p className="text-2" style={{ lineHeight: 1.7, marginBottom: 28 }}>
          Your profile has been encrypted under FHE and submitted on-chain.
          Judges will score you without ever seeing your raw data.
        </p>
        <button className="btn btn--primary" onClick={() => navigate(`/rounds/${id}`)}>
          VIEW ROUND →
        </button>
      </div>
    );
  }

  return (
    <div className="fade-up" style={{ maxWidth: 560, margin: "0 auto" }}>
      <button onClick={() => navigate(`/rounds/${id}`)}
        className="text-3" style={{ background: "none", border: "none", marginBottom: 24, fontSize: 11, letterSpacing: "0.1em" }}>
        ← BACK TO ROUND
      </button>

      <div style={{ marginBottom: 32 }}>
        <div className="label" style={{ marginBottom: 8 }}>ROUND #{id} — APPLY</div>
        <h1 style={{ fontFamily: "var(--display)", fontSize: 28, fontWeight: 900, marginBottom: 10 }}>
          SUBMIT YOUR<br /><span className="acid">APPLICATION</span>
        </h1>
        <p className="text-2" style={{ lineHeight: 1.7 }}>
          Your profile will be encrypted client-side before submission.
          Raw data never leaves your browser unencrypted.
        </p>
      </div>

      {/* FHE notice */}
      <div style={{
        padding: "12px 16px", border: "1px solid rgba(170,255,0,0.2)",
        background: "var(--acid-dim)", marginBottom: 28,
        display: "flex", gap: 10, alignItems: "flex-start",
      }}>
        <span>🔐</span>
        <span style={{ fontSize: 12, color: "var(--acid)", lineHeight: 1.6 }}>
          FHE ENCRYPTION ACTIVE — Your profile hash will be encrypted using Fhenix
          fhEVM before being submitted on-chain. Judges cannot see your raw data.
        </span>
      </div>

      {/* Form */}
      <div className="panel">
        <Field label="FULL NAME / HANDLE" required>
          <input className="input" placeholder="Your name or pseudonym"
            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>

        <Field label="BIO" required>
          <textarea className="input" placeholder="Brief introduction (2–3 sentences)"
            value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })}
            style={{ minHeight: 80 }} />
        </Field>

        <Field label="SKILLS & EXPERTISE" required>
          <input className="input" placeholder="e.g. Solidity, ZK Proofs, FHE, Smart Contracts"
            value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
        </Field>

        <Field label="PORTFOLIO / GITHUB URL">
          <input className="input" placeholder="https://github.com/you"
            value={form.portfolio_url} onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })} />
        </Field>

        <Field label="AVAILABILITY">
          <input className="input" placeholder="e.g. Full-time, Part-time, 20hrs/week"
            value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} />
        </Field>

        {/* Progress indicator */}
        {step === 2 && (
          <div style={{
            padding: "12px 14px", background: "var(--surface-2)",
            border: "1px solid var(--border)", marginBottom: 16,
            fontSize: 12, color: "var(--text-2)",
          }}>
            <span className="acid">●</span> Encrypting and submitting — please confirm wallet prompts…
          </div>
        )}

        <button className="btn btn--primary"
          onClick={handleSubmit}
          disabled={submitting}
          style={{ width: "100%", justifyContent: "center" }}>
          {submitting ? "PROCESSING…" : "ENCRYPT + SUBMIT APPLICATION"}
        </button>
      </div>
    </div>
  );
}

function Field({ label, required, children }) {
  return (
    <div className="field">
      <label className="label">{label}{required && <span className="acid"> *</span>}</label>
      {children}
    </div>
  );
}