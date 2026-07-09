import { useEffect, useState, useMemo } from "react";
import { supabase } from "../lib/supabaseClient";
import { COLORS, SIDE_STYLE } from "../theme";

function dayKey(iso) {
  return new Date(iso).toISOString().slice(0, 10);
}
function shortDayLabel(key) {
  const d = new Date(key + "T00:00:00");
  return d.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "");
}
function formatMinutes(totalSeconds) {
  return Math.round(totalSeconds / 60);
}
function formatHoursMinutes(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  if (h === 0) return `${m} min`;
  return `${h}h${m.toString().padStart(2, "0")}`;
}
function isNight(iso) {
  const hour = new Date(iso).getHours();
  return hour >= 21 || hour < 7; // nuit = 21h -> 6h59
}

const DAYS_WINDOW = 7;

export default function Stats() {
  const [sessions, setSessions] = useState([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const since = new Date();
    since.setDate(since.getDate() - (DAYS_WINDOW - 1));
    since.setHours(0, 0, 0, 0);

    supabase
      .from("sessions")
      .select("*")
      .gte("start_time", since.toISOString())
      .then(({ data, error: err }) => {
        if (err) setError(err.message);
        else setSessions(data || []);
        setReady(true);
      });
  }, []);

  const days = useMemo(() => {
    const arr = [];
    for (let i = DAYS_WINDOW - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      arr.push(d.toISOString().slice(0, 10));
    }
    return arr;
  }, []);

  const byDay = useMemo(() => {
    const map = {};
    for (const k of days) map[k] = { left: 0, right: 0, count: 0 };
    for (const s of sessions) {
      const k = dayKey(s.start_time);
      if (map[k]) {
        map[k][s.side] += s.duration_seconds;
        map[k].count += 1;
      }
    }
    return map;
  }, [sessions, days]);

  const maxSeconds = Math.max(1, ...days.map((k) => byDay[k].left + byDay[k].right));

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayTotal = byDay[todayKey] ? byDay[todayKey].left + byDay[todayKey].right : 0;
  const todayCount = byDay[todayKey] ? byDay[todayKey].count : 0;

  const weekTotal = sessions.reduce((sum, s) => sum + s.duration_seconds, 0);
  const weekAvgPerDay = Math.round(weekTotal / DAYS_WINDOW / 60);

  // Espacement moyen entre le début de chaque tétée (toutes sessions de la période, triées)
  const avgIntervalMinutes = useMemo(() => {
    const sorted = [...sessions].sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
    if (sorted.length < 2) return null;
    let totalGap = 0;
    let count = 0;
    for (let i = 1; i < sorted.length; i++) {
      const gapMs = new Date(sorted[i].start_time) - new Date(sorted[i - 1].start_time);
      const gapMinutes = gapMs / 60000;
      // on ignore les écarts > 12h (nuits sans tétée, pas représentatifs d'un "espacement")
      if (gapMinutes > 0 && gapMinutes <= 12 * 60) {
        totalGap += gapMinutes;
        count += 1;
      }
    }
    return count > 0 ? totalGap / count : null;
  }, [sessions]);

  // Durée moyenne par tétée
  const avgDurationMinutes = sessions.length > 0 ? weekTotal / sessions.length / 60 : null;

  // Répartition jour / nuit (nuit = 21h-6h59)
  const dayNight = useMemo(() => {
    const res = { day: { seconds: 0, count: 0 }, night: { seconds: 0, count: 0 } };
    for (const s of sessions) {
      const bucket = isNight(s.start_time) ? res.night : res.day;
      bucket.seconds += s.duration_seconds;
      bucket.count += 1;
    }
    return res;
  }, [sessions]);
  const dayNightTotalCount = dayNight.day.count + dayNight.night.count;
  const nightPct = dayNightTotalCount > 0 ? Math.round((dayNight.night.count / dayNightTotalCount) * 100) : 0;

  return (
    <div
      style={{
        background: COLORS.card,
        border: `1px solid ${COLORS.line}`,
        borderRadius: 20,
        padding: 20,
        marginTop: 24,
      }}
    >
      <h2 style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 18, margin: "0 0 4px" }}>
        Statistiques
      </h2>
      <p style={{ margin: "0 0 18px", fontSize: 12, color: COLORS.inkSoft }}>7 derniers jours</p>

      {!ready && <p style={{ fontSize: 13, color: COLORS.inkSoft }}>Chargement…</p>}
      {error && <p style={{ fontSize: 13, color: COLORS.rust }}>{error}</p>}

      {ready && (
        <>
          <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
            <StatBox label="Aujourd'hui" value={`${formatMinutes(todayTotal)} min`} sub={`${todayCount} session${todayCount > 1 ? "s" : ""}`} />
            <StatBox label="Moyenne / jour" value={`${weekAvgPerDay} min`} sub="sur 7 jours" />
          </div>

          <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 120 }}>
            {days.map((k) => {
              const d = byDay[k];
              const total = d.left + d.right;
              const heightPct = total / maxSeconds;
              const leftPct = total > 0 ? d.left / total : 0.5;
              return (
                <div key={k} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                  <div
                    style={{
                      width: "100%",
                      height: Math.max(4, heightPct * 96),
                      borderRadius: 6,
                      overflow: "hidden",
                      display: "flex",
                      flexDirection: "column-reverse",
                      background: COLORS.line,
                    }}
                    title={`${formatMinutes(total)} min`}
                  >
                    <div style={{ height: `${leftPct * 100}%`, background: SIDE_STYLE.left.color }} />
                    <div style={{ height: `${(1 - leftPct) * 100}%`, background: SIDE_STYLE.right.color }} />
                  </div>
                  <span style={{ fontSize: 11, color: COLORS.inkSoft, textTransform: "capitalize" }}>
                    {shortDayLabel(k)}
                  </span>
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 16, marginTop: 14, fontSize: 12, color: COLORS.inkSoft }}>
            <LegendDot color={SIDE_STYLE.left.color} label="Gauche" />
            <LegendDot color={SIDE_STYLE.right.color} label="Droite" />
          </div>

          <div style={{ height: 1, background: COLORS.line, margin: "20px 0" }} />

          <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
            <StatBox
              label="Espacement moyen"
              value={avgIntervalMinutes != null ? formatHoursMinutes(avgIntervalMinutes) : "—"}
              sub="entre 2 tétées"
            />
            <StatBox
              label="Durée moyenne"
              value={avgDurationMinutes != null ? formatHoursMinutes(avgDurationMinutes) : "—"}
              sub="par tétée"
            />
          </div>

          <div
            style={{
              background: COLORS.bg,
              borderRadius: 14,
              padding: "12px 14px",
            }}
          >
            <p style={{ margin: "0 0 8px", fontSize: 11, color: COLORS.inkSoft }}>Répartition jour / nuit (21h–7h)</p>
            <div style={{ display: "flex", height: 10, borderRadius: 6, overflow: "hidden", background: COLORS.line }}>
              <div style={{ width: `${100 - nightPct}%`, background: COLORS.ochre }} />
              <div style={{ width: `${nightPct}%`, background: COLORS.ink }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: 12 }}>
              <span>
                <strong>{dayNight.day.count}</strong> le jour ({formatMinutes(dayNight.day.seconds)} min)
              </span>
              <span>
                <strong>{dayNight.night.count}</strong> la nuit ({formatMinutes(dayNight.night.seconds)} min)
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatBox({ label, value, sub }) {
  return (
    <div style={{ flex: 1, background: COLORS.bg, borderRadius: 14, padding: "12px 14px" }}>
      <p style={{ margin: 0, fontSize: 11, color: COLORS.inkSoft }}>{label}</p>
      <p style={{ margin: "2px 0 0", fontFamily: "'JetBrains Mono', monospace", fontSize: 20, fontWeight: 600, color: COLORS.ink }}>
        {value}
      </p>
      <p style={{ margin: 0, fontSize: 11, color: COLORS.inkSoft }}>{sub}</p>
    </div>
  );
}

function LegendDot({ color, label }) {
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, display: "inline-block" }} />
      {label}
    </span>
  );
}
