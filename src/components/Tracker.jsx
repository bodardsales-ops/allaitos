import { useState, useEffect, useRef, useMemo } from "react";
import { Play, Pause, Square, Trash2, Droplet } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { COLORS, SIDE_STYLE } from "../theme";

const CAP_SECONDS = 30 * 60;

function pad(n) {
  return n.toString().padStart(2, "0");
}
function formatDuration(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${pad(m)}:${pad(s)}`;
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

function TimerRing({ elapsed, sideColor }) {
  const size = 260;
  const r = 104;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const progress = Math.min(elapsed / CAP_SECONDS, 1);
  const dashOffset = circumference * (1 - progress);

  const ticks = [];
  for (let m = 5; m < 30; m += 5) {
    const angle = (m / 30) * 360 - 90;
    const rad = (angle * Math.PI) / 180;
    const x1 = cx + (r - 10) * Math.cos(rad);
    const y1 = cy + (r - 10) * Math.sin(rad);
    const x2 = cx + (r + 10) * Math.cos(rad);
    const y2 = cy + (r + 10) * Math.sin(rad);
    ticks.push(
      <line key={m} x1={x1} y1={y1} x2={x2} y2={y2} stroke={COLORS.ochre} strokeWidth="2" opacity="0.55" strokeLinecap="round" />
    );
  }

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={COLORS.line} strokeWidth="10" />
      {ticks}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={sideColor}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        transform={`rotate(-90 ${cx} ${cy})`}
        style={{ transition: "stroke-dashoffset 0.3s linear, stroke 0.3s ease" }}
      />
      <text x={cx} y={cy - 4} textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontSize="40" fontWeight="600" fill={COLORS.ink}>
        {formatDuration(elapsed)}
      </text>
      <text x={cx} y={cy + 24} textAnchor="middle" fontFamily="'Karla', sans-serif" fontSize="12" letterSpacing="1.5" fill={COLORS.inkSoft}>
        MIN : SEC
      </text>
    </svg>
  );
}

export default function Tracker({ user }) {
  const [sessions, setSessions] = useState([]);
  const [ready, setReady] = useState(false);
  const [side, setSide] = useState("left");
  const [status, setStatus] = useState("idle"); // "idle" | "running" | "paused"
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");

  const originalStartRef = useRef(null); // début réel de la session (1er démarrage)
  const segmentStartRef = useRef(null); // début du segment en cours (depuis le dernier "reprendre")
  const accumulatedRef = useRef(0); // secondes déjà comptabilisées avant le segment en cours
  const intervalRef = useRef(null);

  const fetchSessions = async () => {
    const { data, error: err } = await supabase
      .from("sessions")
      .select("*")
      .order("start_time", { ascending: false })
      .limit(200);
    if (err) {
      setError("Impossible de charger l'historique. " + err.message);
    } else {
      setSessions(data || []);
      setError("");
    }
    setReady(true);
  };

  useEffect(() => {
    fetchSessions();

    const channel = supabase
      .channel("sessions-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "sessions" }, () => {
        fetchSessions();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (status === "running") {
      intervalRef.current = setInterval(() => {
        const segmentElapsed = (Date.now() - segmentStartRef.current) / 1000;
        setElapsed(Math.floor(accumulatedRef.current + segmentElapsed));
      }, 250);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [status]);

  const handleStart = () => {
    const now = Date.now();
    originalStartRef.current = now;
    segmentStartRef.current = now;
    accumulatedRef.current = 0;
    setElapsed(0);
    setStatus("running");
  };

  const handlePause = () => {
    accumulatedRef.current += (Date.now() - segmentStartRef.current) / 1000;
    setElapsed(Math.floor(accumulatedRef.current));
    setStatus("paused");
  };

  const handleResume = () => {
    segmentStartRef.current = Date.now();
    setStatus("running");
  };

  const handleStop = async () => {
    const finalElapsed =
      status === "running"
        ? accumulatedRef.current + (Date.now() - segmentStartRef.current) / 1000
        : accumulatedRef.current;
    const finalRounded = Math.floor(finalElapsed);

    setStatus("idle");
    setElapsed(0);

    if (finalRounded < 3) return;

    const { error: err } = await supabase.from("sessions").insert({
      user_id: user.id,
      side,
      start_time: new Date(originalStartRef.current).toISOString(),
      duration_seconds: finalRounded,
    });
    if (err) setError("La sauvegarde a échoué. " + err.message);
    else {
      setError("");
      fetchSessions();
    }
  };

  const handleDelete = async (id) => {
    const { error: err } = await supabase.from("sessions").delete().eq("id", id);
    if (err) setError("La suppression a échoué. " + err.message);
    else fetchSessions();
  };

  const grouped = useMemo(() => {
    const map = {};
    for (const s of sessions) {
      const k = dayKey(s.start_time);
      if (!map[k]) map[k] = [];
      map[k].push(s);
    }
    return Object.entries(map).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [sessions]);

  const sideColor = SIDE_STYLE[side].color;

  return (
    <div>
      <div
        style={{
          background: COLORS.card,
          borderRadius: 20,
          padding: "24px 20px",
          border: `1px solid ${COLORS.line}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
        }}
      >
        <TimerRing elapsed={elapsed} sideColor={sideColor} />

        <div style={{ display: "flex", gap: 8, width: "100%" }}>
          {["left", "right"].map((s) => (
            <button
              key={s}
              disabled={status !== "idle"}
              onClick={() => setSide(s)}
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "10px 0",
                borderRadius: 999,
                border: `1.5px solid ${side === s ? SIDE_STYLE[s].color : COLORS.line}`,
                background: side === s ? SIDE_STYLE[s].color : "transparent",
                color: side === s ? "#fff" : COLORS.inkSoft,
                fontWeight: 700,
                fontSize: 14,
                opacity: status !== "idle" && side !== s ? 0.4 : 1,
                transition: "all 0.2s ease",
              }}
            >
              <Droplet size={14} fill={side === s ? "#fff" : "none"} />
              {SIDE_STYLE[s].label}
            </button>
          ))}
        </div>

        {status === "idle" && (
          <button
            onClick={handleStart}
            style={{
              width: "100%",
              padding: "14px 0",
              borderRadius: 16,
              border: "none",
              background: sideColor,
              color: "#fff",
              fontWeight: 700,
              fontSize: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <Play size={16} fill="#fff" />
            Démarrer
          </button>
        )}

        {status !== "idle" && (
          <div style={{ display: "flex", gap: 8, width: "100%" }}>
            <button
              onClick={status === "running" ? handlePause : handleResume}
              style={{
                flex: 1,
                padding: "14px 0",
                borderRadius: 16,
                border: `1.5px solid ${COLORS.ink}`,
                background: "transparent",
                color: COLORS.ink,
                fontWeight: 700,
                fontSize: 15,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              {status === "running" ? <Pause size={16} /> : <Play size={16} />}
              {status === "running" ? "Pause" : "Reprendre"}
            </button>
            <button
              onClick={handleStop}
              style={{
                flex: 1,
                padding: "14px 0",
                borderRadius: 16,
                border: "none",
                background: COLORS.ink,
                color: "#fff",
                fontWeight: 700,
                fontSize: 15,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <Square size={16} fill="#fff" />
              Terminer
            </button>
          </div>
        )}

        {status === "paused" && (
          <p style={{ margin: 0, fontSize: 12, color: COLORS.ochre, fontWeight: 700 }}>En pause</p>
        )}

        {error && <p style={{ margin: 0, fontSize: 12, color: COLORS.rust }}>{error}</p>}
      </div>

      <section style={{ marginTop: 32 }}>
        <h2 style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 20, margin: "0 0 14px" }}>
          Historique
        </h2>

        {!ready && <p style={{ color: COLORS.inkSoft, fontSize: 14 }}>Chargement des sessions…</p>}

        {ready && grouped.length === 0 && (
          <p style={{ color: COLORS.inkSoft, fontSize: 14 }}>
            Aucune session enregistrée pour l'instant. Lancez le chronomètre pour commencer.
          </p>
        )}

        {grouped.map(([key, daySessions]) => {
          const total = daySessions.reduce((sum, s) => sum + s.duration_seconds, 0);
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
                <span style={{ fontSize: 12, color: COLORS.inkSoft, fontFamily: "'JetBrains Mono', monospace" }}>
                  total {formatDuration(total)}
                </span>
              </div>

              {daySessions
                .sort((a, b) => (a.start_time < b.start_time ? 1 : -1))
                .map((s) => (
                  <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0" }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: SIDE_STYLE[s.side].color,
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ fontSize: 13, color: COLORS.inkSoft, width: 46 }}>{formatClock(s.start_time)}</span>
                    <span style={{ fontSize: 14, fontWeight: 600, flex: 1 }}>{SIDE_STYLE[s.side].label}</span>
                    <span style={{ fontSize: 11, color: COLORS.inkSoft }}>
                      {s.user_id === user.id ? "vous" : "l'autre parent"}
                    </span>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 14, color: COLORS.ink }}>
                      {formatDuration(s.duration_seconds)}
                    </span>
                    <button
                      onClick={() => handleDelete(s.id)}
                      aria-label="Supprimer cette session"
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
