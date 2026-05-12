import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/auth";
import { connectAndLogin, shortAddress } from "@/lib/wallet";
import toast from "react-hot-toast";

export default function Layout() {
  const { wallet, token, clearAuth } = useAuthStore();
  const navigate = useNavigate();

  async function handleConnect() {
    try {
      await connectAndLogin();
      toast.success("Wallet connected");
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Nav */}
      <header style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "rgba(7,8,9,0.9)",
        borderBottom: "1px solid rgba(170,255,0,0.1)",
        backdropFilter: "blur(16px)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 32px", height: 52,
      }}>
        <NavLink to="/" style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{
            fontFamily: "var(--display)", fontSize: 15, fontWeight: 900,
            letterSpacing: 2, color: "var(--acid)",
          }}>PRIVARA</span>
          <span style={{
            width: 6, height: 6, borderRadius: "50%",
            background: "var(--acid)",
            animation: "pulse-dot 1.6s ease-in-out infinite",
            display: "inline-block",
          }} />
        </NavLink>

        <nav style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <NavLink to="/" style={navStyle}>ROUNDS</NavLink>

          {wallet ? (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{
                padding: "6px 12px",
                border: "1px solid rgba(170,255,0,0.2)",
                fontSize: 11, color: "var(--acid)", letterSpacing: "0.1em",
              }}>
                {shortAddress(wallet)}
              </div>
              <button className="btn btn--danger" onClick={clearAuth}
                style={{ padding: "6px 12px", fontSize: 11 }}>
                DISCONNECT
              </button>
            </div>
          ) : (
            <button className="btn btn--primary" onClick={handleConnect}
              style={{ padding: "6px 14px", fontSize: 11 }}>
              CONNECT WALLET
            </button>
          )}
        </nav>
      </header>

      {/* Scan line decoration */}
      <div style={{
        position: "fixed", top: 0, left: 0, right: 0, height: "1px",
        background: "linear-gradient(90deg, transparent, var(--acid), transparent)",
        opacity: 0.4, zIndex: 99,
      }} />

      <main style={{ flex: 1, padding: "40px 32px", maxWidth: 1080, margin: "0 auto", width: "100%" }}>
        <Outlet />
      </main>

      <footer style={{
        borderTop: "1px solid var(--border)",
        padding: "16px 32px",
        display: "flex", justifyContent: "space-between", alignItems: "center",
      }}>
        <span className="text-3" style={{ fontSize: 11, letterSpacing: "0.1em" }}>
          PRIVARA — PRIVATE ON-CHAIN DECISIONS
        </span>
        <span className="text-3" style={{ fontSize: 11 }}>
          FHENIX HELIUM TESTNET
        </span>
      </footer>
    </div>
  );
}

function navStyle({ isActive }) {
  return {
    fontSize: 11,
    letterSpacing: "0.12em",
    color: isActive ? "var(--acid)" : "var(--text-2)",
    borderBottom: isActive ? "1px solid var(--acid)" : "1px solid transparent",
    paddingBottom: 2,
    transition: "var(--transition)",
  };
}