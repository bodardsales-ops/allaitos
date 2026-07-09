import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import { COLORS, FONT_IMPORT } from "./theme";
import Login from "./components/Login";
import Tracker from "./components/Tracker";
import Sleep from "./components/Sleep";
import Diapers from "./components/Diapers";
import Stats from "./components/Stats";

export default function App() {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState("tracker"); // "tracker" | "stats"

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  if (checking) {
    return (
      <div style={{ minHeight: "100vh", background: COLORS.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: COLORS.inkSoft, fontFamily: "'Karla', sans-serif" }}>Chargement…</p>
      </div>
    );
  }

  if (!session) return <Login />;

  return (
    <div
      style={{
        fontFamily: "'Karla', sans-serif",
        background: COLORS.bg,
        minHeight: "100vh",
        color: COLORS.ink,
        padding: "28px 18px 60px",
        maxWidth: 420,
        margin: "0 auto",
        boxSizing: "border-box",
      }}
    >
      <style>{`
        @import url('${FONT_IMPORT}');
        * { box-sizing: border-box; }
        button { font-family: inherit; cursor: pointer; }
        button:focus-visible { outline: 2px solid ${COLORS.ochre}; outline-offset: 2px; }
      `}</style>

      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 22 }}>
        <div>
          <p style={{ margin: 0, fontSize: 12, letterSpacing: 2, textTransform: "uppercase", color: COLORS.inkSoft }}>
            Carnet d'allaitement
          </p>
          <h1 style={{ margin: "2px 0 0", fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 40, letterSpacing: -0.5 }}>
            SAMSON
          </h1>
        </div>
        <button
          onClick={() => supabase.auth.signOut()}
          style={{ background: "none", border: "none", color: COLORS.inkSoft, fontSize: 12, textDecoration: "underline", padding: 0, marginTop: 6 }}
        >
          Déconnexion
        </button>
      </header>

      <nav style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 20 }}>
        {[
          { id: "tracker", label: "Chronomètre" },
          { id: "sleep", label: "Sommeil" },
          { id: "diapers", label: "Couches" },
          { id: "stats", label: "Statistiques" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              padding: "9px 0",
              borderRadius: 12,
              border: `1px solid ${tab === t.id ? COLORS.ink : COLORS.line}`,
              background: tab === t.id ? COLORS.ink : "transparent",
              color: tab === t.id ? "#fff" : COLORS.inkSoft,
              fontWeight: 700,
              fontSize: 13,
            }}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "tracker" && <Tracker user={session.user} />}
      {tab === "sleep" && <Sleep user={session.user} />}
      {tab === "diapers" && <Diapers user={session.user} />}
      {tab === "stats" && <Stats />}
    </div>
  );
}
