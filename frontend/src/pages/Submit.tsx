import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import MonacoPane from "../components/MonacoPane";
import { useAuth } from "../context/AuthContext";
import type { User } from "../types";
import { getApiErrorMessage } from "../utils/apiError";

type EditorLanguage = "JavaScript" | "TypeScript" | "Python" | "JSON" | "Bash";
type MonacoLanguage = "javascript" | "typescript" | "python" | "json" | "shell" | "plaintext";

const DEFAULT_TEMPLATES: Record<EditorLanguage, string> = {
  JavaScript: `const message = "Hello from JavaScript";
console.log(message);

function sum(a, b) {
  return a + b;
}

console.log("2 + 3 =", sum(2, 3));`,
  TypeScript: `type User = {
  name: string;
  role: "admin" | "user";
};

const user: User = {
  name: "Arun",
  role: "user"
};

console.log(\`Welcome, \${user.name}\`);`,
  Python: `name = "Arun"
print(f"Welcome, {name}")

def sum_values(a, b):
    return a + b

print("2 + 3 =", sum_values(2, 3))`,
  JSON: `{
  "name": "Code Review",
  "language": "JSON",
  "status": "ready"
}`,
  Bash: `echo "Hello from Bash"
echo "Current directory:"
pwd`
};

const LANGUAGE_HELP: Record<EditorLanguage, string> = {
  JavaScript: "Dynamic scripts, fast iteration, and browser-friendly output.",
  TypeScript: "Safer JavaScript with types and clearer intent.",
  Python: "Great for scripting, automation, and readable algorithms.",
  JSON: "Structured data and configuration previews.",
  Bash: "Shell scripts for automation and command workflows."
};

const LANGUAGE_TO_MONACO: Record<EditorLanguage, MonacoLanguage> = {
  JavaScript: "javascript",
  TypeScript: "typescript",
  Python: "python",
  JSON: "json",
  Bash: "shell"
};

const PROFILE_MENU_WIDTH = 260;

export default function Submit() {
  const navigate = useNavigate();
  const { user, logout, loading } = useAuth();
  const [language, setLanguage] = useState<EditorLanguage>("TypeScript");
  const [drafts, setDrafts] = useState<Record<EditorLanguage, string>>(DEFAULT_TEMPLATES);
  const [code, setCode] = useState(DEFAULT_TEMPLATES.TypeScript);
  const [output, setOutput] = useState(() =>
    buildOutput("TypeScript", DEFAULT_TEMPLATES.TypeScript)
  );
  const [baseCode, setBaseCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ language?: string; code?: string }>({});
  const [menuOpen, setMenuOpen] = useState(false);

  const profileLabel = useMemo(() => {
    if (!user) {
      return "Guest";
    }

    return user.name || user.email;
  }, [user]);

  useEffect(() => {
    const nextCode = drafts[language] ?? DEFAULT_TEMPLATES[language];
    setCode(nextCode);
    setOutput(buildOutput(language, nextCode));
  }, [language]);

  const handleLanguageChange = (nextLanguage: EditorLanguage) => {
    setDrafts((prev) => ({ ...prev, [language]: code }));
    setLanguage(nextLanguage);
  };

  const handleCodeChange = (value: string) => {
    const nextValue = value;
    setCode(nextValue);
    setDrafts((prev) => ({ ...prev, [language]: nextValue }));
    setOutput(buildOutput(language, nextValue));
  };

  const handleReset = () => {
    const template = DEFAULT_TEMPLATES[language];
    setCode(template);
    setDrafts((prev) => ({ ...prev, [language]: template }));
    setOutput(buildOutput(language, template));
    setError("");
    setFieldErrors({});
  };

  const handleRunPreview = () => {
    setOutput(buildOutput(language, code));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const nextErrors: typeof fieldErrors = {};

    if (!language.trim()) {
      nextErrors.language = "Language is required";
    }

    if (!code.trim()) {
      nextErrors.code = "Code is required";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError("");
      return;
    }

    setFieldErrors({});
    setError("");
    setSaving(true);

    try {
      await api.post("/submissions", { language, baseCode, code });
      navigate("/dashboard");
    } catch (err) {
      setError(getApiErrorMessage(err, "Error submitting"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.page}>
      <header style={styles.topbar}>
        <button type="button" style={styles.brand} onClick={() => navigate("/dashboard")}>
          <span style={styles.brandMark}>&lt;/&gt;</span>
          <span style={styles.brandText}>Code Editor</span>
        </button>

        <div style={styles.profileWrap}>
          <button
            type="button"
            style={styles.profileButton}
            onClick={() => setMenuOpen((value) => !value)}
          >
            <span style={styles.avatar}>{profileLabel.slice(0, 1).toUpperCase()}</span>
            <span style={styles.profileMeta}>
              <strong>{profileLabel}</strong>
              <span>{user?.role ?? "user"}</span>
            </span>
          </button>

          {menuOpen && (
            <div style={styles.profileMenu}>
              <div style={styles.profileMenuHeader}>
                <strong>{profileLabel}</strong>
                <span>{(user as User | null)?.email ?? ""}</span>
              </div>
              <button
                type="button"
                style={styles.logoutButton}
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                  navigate("/login");
                }}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <main style={styles.shell}>
        <section style={styles.hero}>
          <div>
            <p style={styles.kicker}>Professional editor workspace</p>
            <h1 style={styles.title}>Write, preview, and submit code in one place.</h1>
            <p style={styles.subtitle}>
              Switch between JavaScript, TypeScript, Python, JSON, and Bash. Keep the writing
              surface clean and focus on the code.
            </p>
          </div>

          <div style={styles.controls}>
            <div style={styles.selectGroup}>
              <label style={styles.controlLabel}>Language</label>
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value as EditorLanguage)}
                style={styles.select}
              >
                {Object.keys(DEFAULT_TEMPLATES).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <span style={styles.languageHelp}>{LANGUAGE_HELP[language]}</span>
            </div>

            <div style={styles.actionRow}>
              <button type="button" onClick={handleRunPreview} style={styles.secondaryAction}>
                Run preview
              </button>
              <button type="button" onClick={handleReset} style={styles.secondaryAction}>
                Reset
              </button>
            </div>
          </div>
        </section>

        {error && <div style={styles.errorBox}>{error}</div>}

        <form onSubmit={handleSubmit} style={styles.layout}>
          <section style={styles.editorCard}>
            <div style={styles.cardHeader}>
              <div>
                <h2 style={styles.sectionTitle}>Code editor</h2>
                <p style={styles.sectionSubtitle}>Type your solution here.</p>
              </div>
              <span style={styles.badge}>{language}</span>
            </div>

            <div style={styles.editorWrap}>
              <MonacoPane
                key={language}
                language={LANGUAGE_TO_MONACO[language]}
                value={code}
                onChange={handleCodeChange}
              />
            </div>

            {fieldErrors.code && <span style={styles.fieldError}>{fieldErrors.code}</span>}
          </section>

          <section style={styles.outputCard}>
            <div style={styles.cardHeader}>
              <div>
                <h2 style={styles.sectionTitle}>Output</h2>
                <p style={styles.sectionSubtitle}>Live preview of the current code.</p>
              </div>
            </div>

            <div style={styles.outputWrap}>
              <MonacoPane
                language="plaintext"
                readOnly
                value={output}
              />
            </div>
          </section>

          <section style={styles.footerCard}>
            <div>
              <h3 style={styles.footerTitle}>Submission details</h3>
              <p style={styles.footerText}>
                This code will be stored as a submission and can be reviewed later.
              </p>
            </div>

            <div style={styles.baseBlock}>
              <label style={styles.controlLabel}>Baseline Code</label>
              <textarea
                placeholder="Optional reference code for diff view"
                rows={6}
                value={baseCode}
                onChange={(e) => setBaseCode(e.target.value)}
                style={styles.baseEditor}
              />
            </div>

            <div style={styles.submitRow}>
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                style={styles.cancelButton}
              >
                Cancel
              </button>
              <button type="submit" style={styles.submitButton} disabled={saving || loading}>
                {saving ? "Submitting..." : "Submit for review"}
              </button>
            </div>
          </section>
        </form>
      </main>
    </div>
  );
}

function buildOutput(language: EditorLanguage, code: string) {
  const trimmed = code.trim();

  if (!trimmed) {
    return "Output will appear here after you run a preview.";
  }

  if (language === "JSON") {
    try {
      return JSON.stringify(JSON.parse(trimmed), null, 2);
    } catch {
      return "Invalid JSON";
    }
  }

  const logs =
    language === "Python"
      ? extractMatches(trimmed, /print\((.*?)\)/g)
      : language === "Bash"
        ? extractMatches(trimmed, /echo\s+(.+)/g)
        : extractMatches(trimmed, /console\.log\((.*?)\)/g);

  if (logs.length > 0) {
    return logs.map((entry) => `> ${normalizeLiteral(entry)}`).join("\n");
  }

  return `${language} preview ready.\n\n${trimmed.slice(0, 320)}${trimmed.length > 320 ? "\n..." : ""}`;
}

function extractMatches(source: string, pattern: RegExp) {
  const results: string[] = [];
  let match: RegExpExecArray | null = null;

  while ((match = pattern.exec(source)) !== null) {
    results.push(match[1]?.trim() ?? "");
  }

  return results;
}

function normalizeLiteral(value: string) {
  const trimmed = value.trim();

  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith("`") && trimmed.endsWith("`"))
  ) {
    return trimmed.slice(1, -1);
  }

  return trimmed;
}

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    padding: "1rem"
  },
  topbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "1rem",
    width: "min(100%, 1440px)",
    margin: "0 auto 1rem",
    padding: "1rem 1.2rem",
    borderRadius: "1.5rem",
    background: "rgba(255,255,255,0.78)",
    backdropFilter: "blur(18px)",
    border: "1px solid rgba(226, 232, 240, 0.95)",
    boxShadow: "var(--shadow-md)",
    position: "sticky",
    top: "1rem",
    zIndex: 10
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    border: "none",
    background: "transparent",
    padding: 0
  },
  brandMark: {
    width: "2.7rem",
    height: "2.7rem",
    borderRadius: "0.9rem",
    display: "grid",
    placeItems: "center",
    background: "linear-gradient(135deg, rgba(15,118,110,0.15), rgba(37,99,235,0.12))",
    color: "var(--accent-strong)",
    fontWeight: 800,
    fontFamily: "var(--mono)"
  },
  brandText: {
    fontSize: "1.05rem",
    fontWeight: 800,
    letterSpacing: "-0.03em",
    color: "var(--text-strong)"
  },
  profileWrap: {
    position: "relative"
  },
  profileButton: {
    display: "flex",
    alignItems: "center",
    gap: "0.8rem",
    border: "1px solid var(--border-strong)",
    background: "#fff",
    borderRadius: "999px",
    padding: "0.55rem 0.75rem 0.55rem 0.55rem"
  },
  avatar: {
    width: "2.2rem",
    height: "2.2rem",
    borderRadius: "999px",
    display: "grid",
    placeItems: "center",
    background: "var(--accent-soft)",
    color: "var(--accent-strong)",
    fontWeight: 800
  },
  profileMeta: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    lineHeight: 1.2,
    color: "var(--text-strong)"
  },
  profileMenu: {
    position: "absolute",
    right: 0,
    top: "calc(100% + 0.75rem)",
    width: `${PROFILE_MENU_WIDTH}px`,
    background: "#fff",
    borderRadius: "1rem",
    border: "1px solid var(--border)",
    boxShadow: "var(--shadow-lg)",
    padding: "0.9rem"
  },
  profileMenuHeader: {
    display: "flex",
    flexDirection: "column",
    gap: "0.2rem",
    marginBottom: "0.85rem",
    color: "var(--text-soft)"
  },
  logoutButton: {
    width: "100%",
    padding: "0.85rem 1rem",
    border: "none",
    borderRadius: "999px",
    background: "var(--text-strong)",
    color: "#fff",
    fontWeight: 700
  },
  shell: {
    width: "min(100%, 1440px)",
    margin: "0 auto",
    display: "flex",
    flexDirection: "column",
    gap: "1rem"
  },
  hero: {
    display: "flex",
    justifyContent: "space-between",
    gap: "1rem",
    alignItems: "flex-end",
    flexWrap: "wrap",
    padding: "0.5rem 0.2rem 0.25rem"
  },
  kicker: {
    fontSize: "0.78rem",
    fontWeight: 800,
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    color: "var(--text-soft)",
    marginBottom: "0.55rem"
  },
  title: {
    fontSize: "clamp(2rem, 4vw, 3.1rem)",
    lineHeight: 1.04,
    letterSpacing: "-0.06em",
    color: "var(--text-strong)",
    maxWidth: "16ch"
  },
  subtitle: {
    marginTop: "0.75rem",
    maxWidth: "68ch",
    color: "var(--text-soft)"
  },
  controls: {
    minWidth: "300px",
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
    alignItems: "flex-end"
  },
  selectGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "0.45rem",
    width: "100%"
  },
  controlLabel: {
    fontSize: "0.82rem",
    fontWeight: 800,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: "var(--text-soft)"
  },
  select: {
    padding: "0.95rem 1rem",
    borderRadius: "999px",
    border: "1px solid var(--border-strong)",
    background: "#fff",
    color: "var(--text-strong)",
    fontWeight: 600
  },
  languageHelp: {
    fontSize: "0.9rem",
    color: "var(--text-soft)"
  },
  actionRow: {
    display: "flex",
    gap: "0.75rem",
    flexWrap: "wrap",
    justifyContent: "flex-end"
  },
  secondaryAction: {
    padding: "0.8rem 1rem",
    borderRadius: "999px",
    border: "1px solid var(--border-strong)",
    background: "rgba(255,255,255,0.85)",
    color: "var(--text-strong)",
    fontWeight: 700
  },
  errorBox: {
    background: "var(--danger-soft)",
    color: "var(--danger)",
    padding: "0.9rem 1rem",
    borderRadius: "var(--radius-md)",
    border: "1px solid rgba(185, 28, 28, 0.12)"
  },
  layout: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
    gap: "1rem",
    alignItems: "start"
  },
  editorCard: {
    minHeight: "720px",
    background: "rgba(255,255,255,0.82)",
    backdropFilter: "blur(18px)",
    border: "1px solid rgba(226, 232, 240, 0.95)",
    borderRadius: "1.5rem",
    boxShadow: "var(--shadow-lg)",
    padding: "1.25rem",
    display: "flex",
    flexDirection: "column",
    gap: "0.85rem"
  },
  outputCard: {
    minHeight: "720px",
    background: "rgba(255,255,255,0.82)",
    backdropFilter: "blur(18px)",
    border: "1px solid rgba(226, 232, 240, 0.95)",
    borderRadius: "1.5rem",
    boxShadow: "var(--shadow-lg)",
    padding: "1.25rem",
    display: "flex",
    flexDirection: "column",
    gap: "0.85rem"
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "1rem",
    flexWrap: "wrap"
  },
  sectionTitle: {
    fontSize: "1.15rem",
    letterSpacing: "-0.03em",
    color: "var(--text-strong)"
  },
  sectionSubtitle: {
    marginTop: "0.3rem",
    color: "var(--text-soft)"
  },
  badge: {
    padding: "0.4rem 0.75rem",
    borderRadius: "999px",
    background: "var(--accent-soft)",
    color: "var(--accent-strong)",
    fontWeight: 800,
    fontSize: "0.82rem"
  },
  editorWrap: {
    flex: 1,
    minHeight: "560px",
    overflow: "hidden",
    borderRadius: "1rem",
    border: "1px solid var(--border-strong)",
    background: "#0f172a"
  },
  outputWrap: {
    flex: 1,
    minHeight: "560px",
    overflow: "hidden",
    borderRadius: "1rem",
    border: "1px solid var(--border-strong)",
    background: "#f8fafc"
  },
  footerCard: {
    gridColumn: "1 / -1",
    background: "rgba(255,255,255,0.82)",
    backdropFilter: "blur(18px)",
    border: "1px solid rgba(226, 232, 240, 0.95)",
    borderRadius: "1.5rem",
    boxShadow: "var(--shadow-lg)",
    padding: "1.25rem",
    display: "flex",
    flexDirection: "column",
    gap: "1rem"
  },
  footerTitle: {
    fontSize: "1.05rem",
    letterSpacing: "-0.03em",
    color: "var(--text-strong)"
  },
  footerText: {
    marginTop: "0.25rem",
    color: "var(--text-soft)"
  },
  baseBlock: {
    display: "flex",
    flexDirection: "column",
    gap: "0.45rem"
  },
  baseEditor: {
    minHeight: "140px",
    resize: "vertical",
    padding: "1rem",
    borderRadius: "1rem",
    border: "1px solid var(--border-strong)",
    background: "#fff",
    fontFamily: "var(--mono)",
    lineHeight: 1.6
  },
  submitRow: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "0.75rem",
    flexWrap: "wrap"
  },
  cancelButton: {
    padding: "0.9rem 1.15rem",
    borderRadius: "999px",
    border: "1px solid var(--border-strong)",
    background: "#fff",
    color: "var(--text-strong)",
    fontWeight: 700
  },
  submitButton: {
    padding: "0.9rem 1.2rem",
    borderRadius: "999px",
    border: "none",
    background: "var(--accent)",
    color: "#fff",
    fontWeight: 800
  },
  fieldError: {
    color: "var(--danger)",
    fontSize: "0.85rem"
  }
};
