import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import type { Comment, Submission, SubmissionStatus, SubmissionVersion } from "../types";
import DiffView from "../components/DiffView";
import CommentsPanel from "../components/CommentsPanel";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../utils/apiError";

export default function SubmissionDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [versions, setVersions] = useState<SubmissionVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [draftCode, setDraftCode] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editMessage, setEditMessage] = useState("");
  const [hasJustSaved, setHasJustSaved] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    const load = async () => {
      setLoading(true);
      setLoadError("");

      try {
        const [submissionRes, commentsRes] = await Promise.all([
          api.get<Submission>(`/submissions/${id}`),
          api.get<Comment[]>(`/submissions/${id}/comments`)
        ]);

        setSubmission(submissionRes.data);
        setComments(commentsRes.data);
        setDraftCode(submissionRes.data.code);
      } catch (error) {
        setLoadError(getApiErrorMessage(error, "Unable to load submission"));
      } finally {
        setLoading(false);
      }

      try {
        const versionsRes = await api.get<SubmissionVersion[]>(`/submissions/${id}/versions`);
        setVersions(versionsRes.data);
      } catch {
        setVersions([]);
      }
    };

    void load();
  }, [id]);

  const refreshComments = async () => {
    if (!id) {
      return;
    }

    const res = await api.get<Comment[]>(`/submissions/${id}/comments`);
    setComments(res.data);
  };

  const handleAddComment = async (payload: {
    body: string;
    lineNumber?: number;
  }) => {
    if (!id) {
      return;
    }

    await api.post(`/submissions/${id}/comments`, payload);
    await refreshComments();
    setSelectedLine(payload.lineNumber ?? null);
  };

  const updateStatus = async (status: Exclude<SubmissionStatus, "pending">) => {
    if (!id) {
      return;
    }

    await api.put(`/submissions/${id}/status`, { status });
    const res = await api.get<Submission>(`/submissions/${id}`);
    setSubmission(res.data);
    setDraftCode(res.data.code);
  };

  const handleSaveEdit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!id) {
      return;
    }

    setSavingEdit(true);
    setEditMessage("");

    try {
      const res = await api.put<Submission>(`/submissions/${id}`, {
        code: draftCode
      });

      setSubmission(res.data);
      setDraftCode(res.data.code);
      setEditMessage("Your updated code was sent back for review.");
      setHasJustSaved(true);
      await Promise.allSettled([refreshComments(), refreshVersions()]);
    } catch (error) {
      setEditMessage(getApiErrorMessage(error, "Unable to save changes."));
    } finally {
      setSavingEdit(false);
    }
  };

  const refreshVersions = async () => {
    if (!id) {
      return;
    }

    const res = await api.get<SubmissionVersion[]>(`/submissions/${id}/versions`);
    setVersions(res.data);
  };

  if (loading) {
    return <p style={styles.loading}>Loading submission...</p>;
  }

  if (loadError) {
    return (
      <div style={styles.errorState}>
        <p>{loadError}</p>
        <button onClick={() => navigate("/dashboard")} style={styles.backButton}>
          Back to dashboard
        </button>
      </div>
    );
  }

  if (!submission) {
    return (
      <div style={styles.errorState}>
        <p>Submission not found.</p>
        <button onClick={() => navigate("/dashboard")} style={styles.backButton}>
          Back to dashboard
        </button>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.shell}>
        <div style={styles.toolbar}>
          <button onClick={() => navigate("/dashboard")} style={styles.backButton}>
            Back
          </button>

          <div style={styles.meta}>
            <div>
              <p style={styles.kicker}>Submission review</p>
              <h1 style={styles.title}>{submission.language}</h1>
              <p style={styles.subMeta}>by {submission.authorName}</p>
            </div>
            <div style={getStatusBadge(submission.status)}>{submission.status}</div>
          </div>
        </div>

        <div style={styles.layout}>
          <section style={styles.main}>
            <div style={styles.card}>
              <div style={styles.cardHeader}>
                <div>
                  <h2 style={styles.sectionTitle}>Diff view</h2>
                  <p style={styles.helper}>
                    Click a line number in the current column to target a comment.
                  </p>
                </div>
                {!submission.baseCode && (
                  <span style={styles.baselineNotice}>No baseline attached</span>
                )}
              </div>

              <DiffView
                baseCode={submission.baseCode}
                currentCode={submission.code}
                onLineSelect={setSelectedLine}
              />
            </div>

            {user?.role === "reviewer" && (
              <div style={styles.actions}>
                <button
                  onClick={() => void updateStatus("approved")}
                  style={styles.approveBtn}
                >
                  Approve
                </button>
                <button
                  onClick={() => void updateStatus("rejected")}
                  style={styles.rejectBtn}
                >
                  Reject
                </button>
              </div>
            )}

            {user?.role !== "reviewer" && comments.length > 0 && !hasJustSaved && (
              <form onSubmit={handleSaveEdit} style={styles.editCard}>
                <div style={styles.cardHeader}>
                  <div>
                    <h2 style={styles.sectionTitle}>Edit your code</h2>
                    <p style={styles.helper}>
                      Update the submission after reviewer feedback. This will reopen review.
                    </p>
                  </div>
                </div>

                <textarea
                  value={draftCode}
                  onChange={(e) => setDraftCode(e.target.value)}
                  rows={12}
                  style={styles.editTextarea}
                />

                {editMessage && <div style={styles.editMessage}>{editMessage}</div>}

                <div style={styles.editActions}>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    style={styles.saveBtn}
                  >
                    {savingEdit ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </form>
            )}

            {user?.role !== "reviewer" && hasJustSaved && (
              <div style={styles.savedCard}>
                <div>
                  <h2 style={styles.sectionTitle}>Changes saved</h2>
                  <p style={styles.helper}>
                    Your updated code was submitted again and the review is reopened.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setHasJustSaved(false)}
                  style={styles.editAgainBtn}
                >
                  Edit again
                </button>
              </div>
            )}

            <div style={styles.card}>
              <div style={styles.cardHeader}>
                <div>
                  <h2 style={styles.sectionTitle}>Version history</h2>
                  <p style={styles.helper}>Every save creates a new submission version.</p>
                </div>
                <span style={styles.baselineNotice}>{versions.length} versions</span>
              </div>

              <div style={styles.versionList}>
                {versions.map((version) => (
                  <article key={version._id} style={styles.versionItem}>
                    <div style={styles.versionTop}>
                      <strong>Version {version.versionNumber}</strong>
                      <span style={styles.versionMeta}>
                        by {version.editedByName}
                      </span>
                    </div>
                    <pre style={styles.versionCode}>{version.code}</pre>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <aside style={styles.sidebar}>
            <CommentsPanel
              comments={comments}
              selectedLine={selectedLine}
              onSubmit={handleAddComment}
              canAddComment={user?.role === "reviewer"}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}

const getStatusBadge = (status: SubmissionStatus): CSSProperties => {
  const colors: Record<SubmissionStatus, string> = {
    pending: "#b45309",
    approved: "#15803d",
    rejected: "#b91c1c"
  };

  const backgrounds: Record<SubmissionStatus, string> = {
    pending: "var(--warning-soft)",
    approved: "var(--success-soft)",
    rejected: "var(--danger-soft)"
  };

  return {
    background: backgrounds[status],
    color: colors[status],
    padding: "0.45rem 0.85rem",
    borderRadius: "999px",
    fontSize: "0.85rem",
    fontWeight: 700,
    textTransform: "capitalize",
    border: "1px solid rgba(148, 163, 184, 0.15)",
    alignSelf: "flex-start"
  };
};

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    padding: "var(--page-padding)"
  },
  shell: {
    width: "min(100%, var(--content-width))",
    margin: "0 auto"
  },
  toolbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "1rem",
    marginBottom: "1.25rem",
    flexWrap: "wrap"
  },
  backButton: {
    border: "1px solid var(--border-strong)",
    borderRadius: "999px",
    padding: "0.75rem 1rem",
    background: "rgba(255,255,255,0.78)",
    color: "var(--text-strong)",
    fontWeight: 700
  },
  meta: {
    display: "flex",
    alignItems: "flex-end",
    gap: "1rem",
    flexWrap: "wrap"
  },
  kicker: {
    fontSize: "0.82rem",
    fontWeight: 700,
    letterSpacing: "0.14em",
    textTransform: "uppercase",
    color: "var(--text-soft)",
    marginBottom: "0.35rem"
  },
  title: {
    fontSize: "2rem",
    letterSpacing: "-0.05em",
    color: "var(--text-strong)"
  },
  subMeta: {
    color: "var(--text-soft)",
    marginTop: "0.35rem"
  },
  layout: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) 380px",
    gap: "1rem",
    alignItems: "start"
  },
  main: {
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: "1rem"
  },
  sidebar: {
    position: "sticky",
    top: "1rem"
  },
  card: {
    background: "var(--surface)",
    backdropFilter: "blur(18px)",
    border: "1px solid rgba(255, 255, 255, 0.72)",
    borderRadius: "var(--radius-lg)",
    padding: "1.25rem",
    boxShadow: "var(--shadow-md)"
  },
  editCard: {
    background: "var(--surface)",
    backdropFilter: "blur(18px)",
    border: "1px solid rgba(255, 255, 255, 0.72)",
    borderRadius: "var(--radius-lg)",
    padding: "1.25rem",
    boxShadow: "var(--shadow-md)"
  },
  savedCard: {
    background: "var(--surface)",
    backdropFilter: "blur(18px)",
    border: "1px solid rgba(255, 255, 255, 0.72)",
    borderRadius: "var(--radius-lg)",
    padding: "1.25rem",
    boxShadow: "var(--shadow-md)",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "1rem",
    flexWrap: "wrap"
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "1rem",
    alignItems: "flex-start",
    marginBottom: "1rem",
    flexWrap: "wrap"
  },
  sectionTitle: {
    marginBottom: "0.35rem",
    fontSize: "1.35rem",
    letterSpacing: "-0.03em",
    color: "var(--text-strong)"
  },
  helper: {
    color: "var(--text-soft)"
  },
  baselineNotice: {
    padding: "0.45rem 0.75rem",
    borderRadius: "999px",
    background: "var(--warning-soft)",
    color: "var(--warning)",
    border: "1px solid rgba(180, 83, 9, 0.12)",
    fontSize: "0.85rem",
    fontWeight: 700
  },
  actions: {
    display: "flex",
    gap: "0.75rem",
    flexWrap: "wrap"
  },
  editTextarea: {
    width: "100%",
    borderRadius: "var(--radius-md)",
    border: "1px solid var(--border-strong)",
    padding: "1rem",
    background: "rgba(255,255,255,0.95)",
    fontFamily: "var(--mono)",
    lineHeight: 1.6,
    resize: "vertical",
    minHeight: "18rem"
  },
  editActions: {
    display: "flex",
    justifyContent: "flex-end",
    marginTop: "0.9rem"
  },
  saveBtn: {
    padding: "0.85rem 1.15rem",
    border: "none",
    borderRadius: "999px",
    background: "var(--accent)",
    color: "#fff",
    fontWeight: 700
  },
  editAgainBtn: {
    padding: "0.85rem 1.15rem",
    border: "1px solid var(--border-strong)",
    borderRadius: "999px",
    background: "#fff",
    color: "var(--text-strong)",
    fontWeight: 700
  },
  editMessage: {
    marginTop: "0.9rem",
    padding: "0.8rem 0.9rem",
    borderRadius: "var(--radius-sm)",
    background: "rgba(15, 118, 110, 0.08)",
    color: "var(--accent-strong)",
    border: "1px solid rgba(15, 118, 110, 0.12)"
  },
  versionList: {
    display: "flex",
    flexDirection: "column",
    gap: "0.85rem"
  },
  versionItem: {
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-md)",
    padding: "0.9rem",
    background: "rgba(248, 250, 252, 0.95)"
  },
  versionTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: "1rem",
    flexWrap: "wrap",
    marginBottom: "0.6rem"
  },
  versionMeta: {
    color: "var(--text-soft)",
    fontSize: "0.88rem"
  },
  versionCode: {
    margin: 0,
    fontFamily: "var(--mono)",
    fontSize: "0.88rem",
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    color: "var(--text-strong)"
  },
  approveBtn: {
    padding: "0.8rem 1.1rem",
    border: "none",
    borderRadius: "999px",
    background: "var(--success)",
    color: "#fff",
    fontWeight: 700
  },
  rejectBtn: {
    padding: "0.8rem 1.1rem",
    border: "none",
    borderRadius: "999px",
    background: "var(--danger)",
    color: "#fff",
    fontWeight: 700
  },
  loading: {
    textAlign: "center",
    marginTop: "4rem",
    color: "var(--text-soft)"
  },
  errorState: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "1rem"
  }
};
