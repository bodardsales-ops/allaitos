import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { COLORS } from "../theme";

export default function Login() {
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (err) throw err;
      } else {
        const { error: err } = await supabase.auth.signUp({ email, password });
        if (err) throw err;
        setMessage("Compte créé. Vérifiez votre email pour confirmer, puis connectez-vous.");
      }
    } catch (err) {
      setError(err.message || "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: COLORS.bg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        fontFamily: "'Karla', sans-serif",
        color: COLORS.ink,
      }}
    >
      <div style={{ width: "100%", maxWidth: 360 }}>
        <p
          style={{
            margin: 0,
            fontSize: 12,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: COLORS.inkSoft,
            textAlign: "center",
          }}
        >
          Carnet d'allaitement
        </p>
        <h1
          style={{
            margin: "2px 0 28px",
            fontFamily: "'Fraunces', serif",
            fontWeight: 600,
            fontSize: 40,
            textAlign: "center",
          }}
        >
          SAMSON
        </h1>

        <form
          onSubmit={handleSubmit}
          style={{
            background: COLORS.card,
            border: `1px solid ${COLORS.line}`,
            borderRadius: 20,
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <label style={{ fontSize: 13, fontWeight: 600 }}>
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
            />
          </label>

          <label style={{ fontSize: 13, fontWeight: 600 }}>
            Mot de passe
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle}
            />
          </label>

          {error && <p style={{ margin: 0, fontSize: 13, color: COLORS.rust }}>{error}</p>}
          {message && <p style={{ margin: 0, fontSize: 13, color: COLORS.moss }}>{message}</p>}

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: 4,
              padding: "12px 0",
              borderRadius: 14,
              border: "none",
              background: COLORS.ink,
              color: "#fff",
              fontWeight: 700,
              fontSize: 15,
            }}
          >
            {loading ? "Un instant…" : mode === "signin" ? "Se connecter" : "Créer le compte"}
          </button>

          <button
            type="button"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError("");
              setMessage("");
            }}
            style={{
              background: "none",
              border: "none",
              color: COLORS.inkSoft,
              fontSize: 13,
              textDecoration: "underline",
              padding: 0,
            }}
          >
            {mode === "signin" ? "Pas encore de compte ? En créer un" : "Déjà un compte ? Se connecter"}
          </button>
        </form>
      </div>
    </div>
  );
}

const inputStyle = {
  display: "block",
  width: "100%",
  marginTop: 6,
  padding: "10px 12px",
  borderRadius: 10,
  border: `1px solid ${COLORS.line}`,
  fontSize: 15,
  fontFamily: "inherit",
  boxSizing: "border-box",
};
