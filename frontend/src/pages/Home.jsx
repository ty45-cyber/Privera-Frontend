import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import RoundCard from "@/components/RoundCard";
import toast from "react-hot-toast";

const STATUS_FILTERS = ["ALL", "OPEN", "SCORING", "SETTLED"];

export default function Home() {
  const [rounds, setRounds] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const wallet = useAuthStore((s) => s.wallet);
  const navigate = useNavigate();

  useEffect(() => {
    fetchRounds();
  }, [filter]);

  async function fetchRounds() {
    setLoading(true);
    try {
      const params = filter !== "ALL" ? `?status_filter=${filter}` : "";
      const data = await api.get(`/rounds/${params}`);
      setRounds(data);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fade-up">
      {/* Header */}
      <div style={{ marginBottom: 40 }}>
        <div style={{
          fontSize: 10, letterSpacing: "0.2em", color: "var(--text-3)",
          marginBottom: 12,
        }}>
          — ACTIVE BOUNTY ROUNDS
        </div>
        <h1 style={{
          fontFamily: "var(--display)", fontSize: "clamp(28px, 5vw, 48px)",
          fontWeight: 900, lineHeight: 1, letterSpacing: -1,
          marginBottom: 16,
        }}>
          PRIVATE<br />
          <span className="acid">DECISIONS.</span>
        </h1>
        <p className="text-2" style={{ maxWidth: 420, lineHeight: 1.7 }}>
          Score, rank, and pay — without exposing sensitive data.
          All computation runs under FHE on Fhenix.
        </p>
      </div>

      {/* Toolbar */}
      <div style={{
        display: "flex", justifyContent: "space-between",
        alignItems: "center", marginBottom: 24,
        flexWrap: "wrap", gap: 12,
      }}>
        <div style={{ display: "flex", gap: 4 }}>
          {STATUS_FILTERS.map((f) => (
            <button
              key={f}
              className="btn"
              onClick={() => setFilter(f)}
              style={{
                padding: "6px 12px",
                fontSize: 10,
                letterSpacing: "0.1em",
                ...(filter === f ? {
                  borderColor: "var(--acid)",
                  color: "var(--acid)",
                  background: "var(--acid-dim)",
                } : {}),
              }}
            >
              {f}
            </button>
          ))}
        </div>

        {wallet && (
          <button className="btn btn--primary"
            onClick={() => navigate("/rounds/new")}
            style={{ fontSize: 11 }}>
            + CREATE ROUND
          </button>
        )}
      </div>

      {/* Grid */}
      {loading ? (
        <LoadingGrid />
      ) : rounds.length === 0 ? (
        <EmptyState filter={filter} />
      ) : (
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
          gap: 16,
        }}>
          {rounds.map((r, i) => (
            <div key={r.id} className="fade-up"
              style={{ animationDelay: `${i * 60}ms` }}>
              <RoundCard round={r} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function LoadingGrid() {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
      gap: 16,
    }}>
      {[...Array(6)].map((_, i) => (
        <div key={i} className="panel" style={{ height: 180, opacity: 0.4 }}>
          <div style={{
            height: 10, width: "40%", background: "var(--surface-2)",
            borderRadius: 2, marginBottom: 16,
          }} />
          <div style={{ height: 14, width: "70%", background: "var(--surface-2)", borderRadius: 2, marginBottom: 8 }} />
          <div style={{ height: 10, width: "90%", background: "var(--surface-2)", borderRadius: 2 }} />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ filter }) {
  return (
    <div style={{ textAlign: "center", padding: "80px 32px" }}>
      <div style={{
        fontFamily: "var(--display)", fontSize: 11, letterSpacing: 3,
        color: "var(--text-3)", marginBottom: 12,
      }}>NO ROUNDS FOUND</div>
      <p className="text-2">
        {filter !== "ALL" ? `No ${filter} rounds at this time.` : "No rounds have been created yet."}
      </p>
    </div>
  );
}