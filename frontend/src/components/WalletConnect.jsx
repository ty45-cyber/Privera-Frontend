import { connectAndLogin } from "@/lib/wallet";
import { useAuthStore } from "@/store/auth";
import toast from "react-hot-toast";

export default function WalletConnect({ message = "Connect your wallet to continue." }) {
  const wallet = useAuthStore((s) => s.wallet);

  async function handle() {
    try {
      await connectAndLogin();
    } catch (e) {
      toast.error(e.message);
    }
  }

  if (wallet) return null;

  return (
    <div className="panel" style={{ textAlign: "center", padding: "48px 32px", maxWidth: 480, margin: "80px auto" }}>
      <div style={{
        fontFamily: "var(--display)", fontSize: 11, letterSpacing: 3,
        color: "var(--text-3)", marginBottom: 16,
      }}>AUTHENTICATION REQUIRED</div>
      <p className="text-2" style={{ marginBottom: 28, lineHeight: 1.7 }}>{message}</p>
      <button className="btn btn--primary" onClick={handle}>
        CONNECT WALLET
      </button>
    </div>
  );
}