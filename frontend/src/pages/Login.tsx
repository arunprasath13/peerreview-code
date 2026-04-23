import { useState, type CSSProperties, type FormEvent } from "react";
import api from "../services/api";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { AuthResponse } from "../types";
import { getApiErrorMessage } from "../utils/apiError";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors: typeof fieldErrors = {};

    if (!form.email.trim()) {
      nextErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = "Enter a valid email";
    }

    if (!form.password) {
      nextErrors.password = "Password is required";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError("");
      return;
    }

    setFieldErrors({});
    setError("");

    try {
      const res = await api.post<AuthResponse>("/auth/login", form);
      login(res.data);
      navigate("/dashboard");
    } catch (err) {
      setError(getApiErrorMessage(err, "Invalid credentials"));
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.logo}>CR</div>
          <h1 style={styles.title}>Welcome back</h1>
          <p style={styles.subtitle}>Sign in to review submissions and leave feedback.</p>
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Email</label>
            <input
              name="email"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              style={styles.input}
              required
            />
            {fieldErrors.email && <span style={styles.fieldError}>{fieldErrors.email}</span>}
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>Password</label>
            <input
              name="password"
              type="password"
              placeholder="Your password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              style={styles.input}
              required
            />
            {fieldErrors.password && (
              <span style={styles.fieldError}>{fieldErrors.password}</span>
            )}
          </div>

          <button type="submit" style={styles.button}>
            Sign In
          </button>
        </form>

        <p style={styles.linkText}>
          Don't have an account?{" "}
          <button type="button" style={styles.link} onClick={() => navigate("/register")}>
            Create one
          </button>
        </p>
      </div>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  container: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    padding: "var(--page-padding)"
  },
  card: {
    width: "min(100%, 440px)",
    background: "var(--surface)",
    backdropFilter: "blur(18px)",
    border: "1px solid rgba(255, 255, 255, 0.72)",
    borderRadius: "var(--radius-lg)",
    boxShadow: "var(--shadow-lg)",
    padding: "2rem"
  },
  header: {
    textAlign: "center",
    marginBottom: "1.5rem"
  },
  logo: {
    width: "3rem",
    height: "3rem",
    margin: "0 auto 1rem",
    borderRadius: "999px",
    display: "grid",
    placeItems: "center",
    background: "var(--accent-soft)",
    color: "var(--accent-strong)",
    fontWeight: 800,
    letterSpacing: "0.08em"
  },
  title: {
    margin: 0,
    fontSize: "1.8rem",
    fontWeight: 700,
    color: "var(--text-strong)",
    letterSpacing: "-0.03em"
  },
  subtitle: {
    color: "var(--text-soft)",
    marginTop: "0.55rem",
    fontSize: "0.98rem"
  },
  errorBox: {
    background: "var(--danger-soft)",
    color: "var(--danger)",
    padding: "0.85rem 1rem",
    borderRadius: "var(--radius-sm)",
    fontSize: "0.92rem",
    marginBottom: "1rem",
    textAlign: "center",
    border: "1px solid rgba(185, 28, 28, 0.12)"
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem"
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "0.45rem"
  },
  label: {
    fontSize: "0.9rem",
    fontWeight: 600,
    color: "var(--text-strong)"
  },
  input: {
    padding: "0.9rem 1rem",
    border: "1px solid var(--border-strong)",
    borderRadius: "var(--radius-sm)",
    fontSize: "1rem",
    outline: "none",
    background: "rgba(255,255,255,0.95)"
  },
  button: {
    padding: "0.95rem 1rem",
    backgroundColor: "var(--accent)",
    color: "#fff",
    border: "none",
    borderRadius: "999px",
    fontSize: "1rem",
    fontWeight: 700,
    cursor: "pointer",
    marginTop: "0.5rem"
  },
  linkText: {
    marginTop: "1.25rem",
    textAlign: "center",
    fontSize: "0.93rem",
    color: "var(--text-soft)"
  },
  link: {
    color: "var(--accent-strong)",
    cursor: "pointer",
    fontWeight: 700,
    background: "transparent",
    border: "none",
    padding: 0
  },
  fieldError: {
    color: "var(--danger)",
    fontSize: "0.85rem"
  }
};
