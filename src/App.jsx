import { useState } from "react";
import { COLORS, FONT_IMPORT } from "./theme";
import Tracker from "./components/Tracker";
import Sleep from "./components/Sleep";
import Diapers from "./components/Diapers";
import Stats from "./components/Stats";

export default function App() {
  const [tab, setTab] = useState("tracker"); // "tracker" | "sleep" | "diapers" | "stats"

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

      <header style={{ marginBottom: 22 }}>
        <p style={{ margin: 0, fontSize: 12, letterSpacing: 2, textTransform: "uppercase", color: COLORS.inkSoft }}>
          Carnet d'allaitement
        </p>
        <h1 style={{ margin: "2px 0 0", fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 40, letterSpacing: -0.5 }}>
          SAMSON
        </h1>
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

      {tab === "tracker" && <Tracker />}
      {tab === "sleep" && <Sleep />}
      {tab === "diapers" && <Diapers />}
      {tab === "stats" && <Stats />}
    </div>
  );
}
