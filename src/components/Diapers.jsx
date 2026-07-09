import { useState, useEffect, useMemo } from "react";
import { Trash2 } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { COLORS } from "../theme";

function pad(n) {
  return n.toString().padStart(2, "0");
}
function toLocalInputValue(date) {
  const d = new Date(date);
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 16);
}
function fromLocalInputValue(value) {
  return new Date(value).toISOString();
}
function formatClock(iso) {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function dayKey(iso) {
  return new Date(iso).toISOString().slice(0, 10);
}
function dayLabel(key) {
  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);
  const yest = new Date(today);
  yest.setDate(yest.getDate() - 1);
  const yestKey = yest.toISOString().slice(0, 10);
  if (key === todayKey) return "Aujourd'hui";
  if (key === yestKey) return "Hier";
  const d = new Date(key + "T00:00:00");
  const label = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

const TYPE_STYLE = {
  pipi: { color: "#C9A227", label: "Pipi" },
  caca: { color: "#7C5C3E", label: "Caca" },
  les_deux: { color: "#A8562E", label: "Les deux" },
};

export default function Diapers({ user }) {
  const [entries, setEntries] = useState([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [type, setType] = useState("pipi");
  const [time, setTime] = useState(toLocalInputValue(new Date()));

  const fetchEntries = async () => {
    const { data, error: err } = await supabase
      .from("diapers")
      .select("*")
      .order("time", { ascending: false })
      .limit(300);
    if (err) setError("Impossible de charger l'historique. " + err.message);
    else {
      setEntries(data || []);
      setError("");
    }
    setReady(true);
  };

  useEffect(() => {
    fetchEntries();
    const channel = supabase
      .channel("diapers-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "diapers" }, () => fetchEntries())
      .subscribe();
    return () => supabase.removeChannel(channel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const { error: err } = await supabase.from("diapers").insert({
      user_id: user.id,
      type,
      time: fromLocalInputValue(time),
    });
    setSaving(false);
    if (err) setError("La sauvegarde a échoué. " + err.message);
    else {
      setTime(toLocalInputValue(new Date()));
      fetchEntries();
    }
  };

  const handleDelete = async (id) => {
    const { error: err } = await supabase.from("diapers").delete().eq("id", id);
    if (err) setError("La suppression a échoué. " + err.message);
    else fetchEntries();
  };

  const grouped = useMemo(() => {
    const map = {};
    for (const s of entries) {
      const k = dayKey(s.time);
      if (!map[k]) map[k] = [];
      map[k].push(s);
    }
    return Object.entries(map).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [entries]);

  return (
    <div>
      <form
        onSubmit={handleSubmit}
        style={{
          background: COLORS.card,
          border: `1px solid ${COLORS.line}`,
          borderRadius: 20,
          padding: "20px 18px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", gap: 8 }}>
          {Object.entries(TYPE_STYLE).map(([key, s]) => (
            <button
              key={key}
              type="button"
              onClick={() => setType(key)}
              style={{
                flex: 1,
                padding: "10px 0",
                borderRadius: 999,
                border: `1.5px solid ${type === key ? s.color : COLORS.line}`,
                background: type === key ? s.color : "transparent",
                color: type === key ? "#fff" : COLORS.inkSoft,
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        <label style={{ fontSize: 12, fontWeight: 700, color: COLORS.inkSoft }}>
          Heure
          <input
            type="datetime-local"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            required
            style={{
              display: "block",
              width: "100%",
              marginTop: 4,
              padding: "9px 10px",
              borderRadius: 10,
              border: `1px solid ${COLORS.line}`,
              fontSize: 14,
              fontFamily: "inherit",
              boxSizing: "border-box",
              background: "#fff",
              color: COLORS.ink,
            }}
          />
        </label>

        {error && <p style={{ margin: 0, fontSize: 12, color: COLORS.rust }}>{error}</p>}

        <button
          type="submit"
          disabled={saving}
          style={{
            padding: "12px 0",
            borderRadius: 14,
            border: "none",
            background: TYPE_STYLE[type].color,
            color: "#fff",
            fontWeight: 700,
            fontSize: 15,
          }}
        >
          {saving ? "Enregistrement…" : "Enregistrer"}
        </button>
      </form>

      <section style={{ marginTop: 32 }}>
        <h2 style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 20, margin: "0 0 14px" }}>
          Historique
        </h2>

        {!ready && <p style={{ color: COLORS.inkSoft, fontSize: 14 }}>Chargement…</p>}
        {ready && grouped.length === 0 && (
          <p style={{ color: COLORS.inkSoft, fontSize: 14 }}>Aucune couche enregistrée pour l'instant.</p>
        )}

        {grouped.map(([key, dayEntries]) => {
          const pipis = dayEntries.filter((d) => d.type === "pipi" || d.type === "les_deux").length;
          const cacas = dayEntries.filter((d) => d.type === "caca" || d.type === "les_deux").length;
          return (
            <div key={key} style={{ marginBottom: 22 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  borderBottom: `1px solid ${COLORS.line}`,
                  paddingBottom: 6,
                  marginBottom: 10,
                }}
              >
                <span style={{ fontWeight: 700, fontSize: 14 }}>{dayLabel(key)}</span>
                <span style={{ fontSize: 12, color: COLORS.inkSoft }}>
                  {pipis} pipi{pipis > 1 ? "s" : ""} · {cacas} caca{cacas > 1 ? "s" : ""}
                </span>
              </div>

              {dayEntries
                .sort((a, b) => (a.time < b.time ? 1 : -1))
                .map((d) => (
                  <div key={d.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 0" }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: TYPE_STYLE[d.type].color,
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ fontSize: 13, color: COLORS.inkSoft, width: 46 }}>{formatClock(d.time)}</span>
                    <span style={{ fontSize: 14, fontWeight: 600, flex: 1 }}>{TYPE_STYLE[d.type].label}</span>
                    <button
                      onClick={() => handleDelete(d.id)}
                      aria-label="Supprimer"
                      style={{ background: "none", border: "none", padding: 4, color: COLORS.inkSoft, display: "flex" }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
            </div>
          );
        })}
      </section>
    </div>
  );
}
