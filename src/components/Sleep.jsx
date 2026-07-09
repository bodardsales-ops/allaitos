import { useState, useEffect, useMemo } from "react";
import { Trash2, Moon, Droplet, Circle } from "lucide-react";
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
function formatHoursMinutes(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  if (h === 0) return `${m} min`;
  return `${h}h${pad(m)}`;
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

const inputStyle = {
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
};

const SLEEP_COLOR = "#5B7290";

export default function Sleep({ user }) {
  const [entries, setEntries] = useState([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const now = () => toLocalInputValue(new Date());

  const [start, setStart] = useState(now());
  const [end, setEnd] = useState(now());
  const [milkNeeded, setMilkNeeded] = useState(false);
  const [hadPoop, setHadPoop] = useState(false);
  const [poopTime, setPoopTime] = useState(now());
  const [hadPee, setHadPee] = useState(false);
  const [peeTime, setPeeTime] = useState(now());

  const fetchEntries = async () => {
    const { data, error: err } = await supabase
      .from("sleep_sessions")
      .select("*")
      .order("start_time", { ascending: false })
      .limit(200);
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
      .channel("sleep-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "sleep_sessions" }, () => fetchEntries())
      .subscribe();
    return () => supabase.removeChannel(channel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = () => {
    setStart(now());
    setEnd(now());
    setMilkNeeded(false);
    setHadPoop(false);
    setPoopTime(now());
    setHadPee(false);
    setPeeTime(now());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const startIso = fromLocalInputValue(start);
    const endIso = fromLocalInputValue(end);
    if (new Date(endIso) < new Date(startIso)) {
      setError("L'heure de fin doit être après l'heure de début.");
      return;
    }

    setSaving(true);
    const { error: err } = await supabase.from("sleep_sessions").insert({
      user_id: user.id,
      start_time: startIso,
      end_time: endIso,
      milk_needed: milkNeeded,
      had_poop: hadPoop,
      poop_time: hadPoop ? fromLocalInputValue(poopTime) : null,
      had_pee: hadPee,
      pee_time: hadPee ? fromLocalInputValue(peeTime) : null,
    });
    setSaving(false);

    if (err) setError("La sauvegarde a échoué. " + err.message);
    else {
      resetForm();
      fetchEntries();
    }
  };

  const handleDelete = async (id) => {
    const { error: err } = await supabase.from("sleep_sessions").delete().eq("id", id);
    if (err) setError("La suppression a échoué. " + err.message);
    else fetchEntries();
  };

  const grouped = useMemo(() => {
    const map = {};
    for (const s of entries) {
      const k = dayKey(s.start_time);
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
        <div style={{ display: "flex", gap: 10 }}>
          <label style={{ flex: 1, fontSize: 12, fontWeight: 700, color: COLORS.inkSoft }}>
            Endormissement
            <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} style={inputStyle} required />
          </label>
          <label style={{ flex: 1, fontSize: 12, fontWeight: 700, color: COLORS.inkSoft }}>
            Réveil
            <input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} style={inputStyle} required />
          </label>
        </div>

        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 600 }}>
          <input type="checkbox" checked={milkNeeded} onChange={(e) => setMilkNeeded(e.target.checked)} style={{ width: 16, height: 16 }} />
          A eu besoin de boire du lait
        </label>

        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 600 }}>
          <input type="checkbox" checked={hadPoop} onChange={(e) => setHadPoop(e.target.checked)} style={{ width: 16, height: 16 }} />
          A fait caca
        </label>
        {hadPoop && (
          <label style={{ fontSize: 12, fontWeight: 700, color: COLORS.inkSoft, marginLeft: 24, marginTop: -8 }}>
            À quelle heure ?
            <input type="datetime-local" value={poopTime} onChange={(e) => setPoopTime(e.target.value)} style={inputStyle} />
          </label>
        )}

        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 600 }}>
          <input type="checkbox" checked={hadPee} onChange={(e) => setHadPee(e.target.checked)} style={{ width: 16, height: 16 }} />
          A fait pipi au réveil
        </label>
        {hadPee && (
          <label style={{ fontSize: 12, fontWeight: 700, color: COLORS.inkSoft, marginLeft: 24, marginTop: -8 }}>
            À quelle heure ?
            <input type="datetime-local" value={peeTime} onChange={(e) => setPeeTime(e.target.value)} style={inputStyle} />
          </label>
        )}

        {error && <p style={{ margin: 0, fontSize: 12, color: COLORS.rust }}>{error}</p>}

        <button
          type="submit"
          disabled={saving}
          style={{
            padding: "12px 0",
            borderRadius: 14,
            border: "none",
            background: SLEEP_COLOR,
            color: "#fff",
            fontWeight: 700,
            fontSize: 15,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <Moon size={15} fill="#fff" />
          {saving ? "Enregistrement…" : "Enregistrer la sieste"}
        </button>
      </form>

      <section style={{ marginTop: 32 }}>
        <h2 style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 20, margin: "0 0 14px" }}>
          Historique du sommeil
        </h2>

        {!ready && <p style={{ color: COLORS.inkSoft, fontSize: 14 }}>Chargement…</p>}
        {ready && grouped.length === 0 && (
          <p style={{ color: COLORS.inkSoft, fontSize: 14 }}>Aucune sieste enregistrée pour l'instant.</p>
        )}

        {grouped.map(([key, daySessions]) => {
          const totalMinutes = daySessions.reduce(
            (sum, s) => sum + (new Date(s.end_time) - new Date(s.start_time)) / 60000,
            0
          );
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
                <span style={{ fontSize: 12, color: COLORS.inkSoft }}>{formatHoursMinutes(totalMinutes)} de sommeil</span>
              </div>

              {daySessions
                .sort((a, b) => (a.start_time < b.start_time ? 1 : -1))
                .map((s) => {
                  const durationMin = (new Date(s.end_time) - new Date(s.start_time)) / 60000;
                  return (
                    <div
                      key={s.id}
                      style={{
                        padding: "10px 0",
                        borderBottom: `1px solid ${COLORS.line}`,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <Moon size={14} color={SLEEP_COLOR} />
                        <span style={{ fontSize: 14, fontWeight: 600, flex: 1 }}>
                          {formatClock(s.start_time)} → {formatClock(s.end_time)}
                        </span>
                        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13 }}>
                          {formatHoursMinutes(durationMin)}
                        </span>
                        <button
                          onClick={() => handleDelete(s.id)}
                          aria-label="Supprimer"
                          style={{ background: "none", border: "none", padding: 4, color: COLORS.inkSoft, display: "flex" }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      {(s.milk_needed || s.had_poop || s.had_pee) && (
                        <div style={{ display: "flex", gap: 12, marginTop: 6, marginLeft: 24, fontSize: 11, color: COLORS.inkSoft }}>
                          {s.milk_needed && (
                            <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                              <Droplet size={11} /> lait
                            </span>
                          )}
                          {s.had_poop && (
                            <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                              <Circle size={11} /> caca {s.poop_time ? `à ${formatClock(s.poop_time)}` : ""}
                            </span>
                          )}
                          {s.had_pee && (
                            <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                              <Circle size={11} /> pipi {s.pee_time ? `à ${formatClock(s.pee_time)}` : ""}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          );
        })}
      </section>
    </div>
  );
}
