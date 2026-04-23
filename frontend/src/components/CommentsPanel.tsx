import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import type { Comment } from "../types";

interface CommentsPanelProps {
  comments: Comment[];
  selectedLine: number | null;
  onSubmit: (payload: { body: string; lineNumber?: number }) => Promise<void>;
  canAddComment?: boolean;
}

export default function CommentsPanel({
  comments,
  selectedLine,
  onSubmit,
  canAddComment = true
}: CommentsPanelProps) {
  const [body, setBody] = useState("");
  const [lineNumber, setLineNumber] = useState<number | "">(selectedLine ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLineNumber(selectedLine ?? "");
  }, [selectedLine]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!body.trim()) {
      setError("Comment cannot be empty");
      return;
    }

    setError("");
    setSaving(true);

    try {
      await onSubmit({
        body: body.trim(),
        lineNumber: lineNumber === "" ? undefined : lineNumber
      });
      setBody("");
    } catch {
      setError("Unable to save comment");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.panel}>
      <div style={styles.header}>
        <h3 style={styles.title}>{canAddComment ? "Comments" : "Reviewer comments"}</h3>
        <span style={styles.count}>{comments.length}</span>
      </div>

      {canAddComment ? (
        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.inline}>
            <label style={styles.label}>
              Line
              <input
                type="number"
                min={1}
                value={lineNumber}
                onChange={(e) =>
                  setLineNumber(e.target.value === "" ? "" : Number(e.target.value))
                }
                style={styles.input}
                placeholder="Optional"
              />
            </label>
            <span style={styles.helper}>
              Selected line: {selectedLine ?? "none"}
            </span>
          </div>

          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            style={styles.textarea}
            placeholder="Leave a review comment"
            rows={4}
          />

          {error && <div style={styles.error}>{error}</div>}

          <button type="submit" disabled={saving} style={styles.button}>
            {saving ? "Saving..." : "Add Comment"}
          </button>
        </form>
      ) : (
        <p style={styles.readOnlyHint}>
          Review comments are visible here. Only reviewers can add new comments.
        </p>
      )}

      <div style={styles.list}>
        {comments.length === 0 ? (
          <p style={styles.empty}>No comments yet.</p>
        ) : (
          comments.map((comment) => (
            <article key={comment._id} style={styles.comment}>
              <div style={styles.commentMeta}>
                <strong>{comment.authorName}</strong>
                <span>
                  {comment.lineNumber ? `Line ${comment.lineNumber}` : "General"}
                </span>
              </div>
              <p style={styles.commentBody}>{comment.body}</p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  panel: {
    background: "var(--surface)",
    backdropFilter: "blur(18px)",
    borderRadius: "var(--radius-lg)",
    padding: "1.25rem",
    boxShadow: "var(--shadow-md)",
    border: "1px solid rgba(255, 255, 255, 0.72)"
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "1rem",
    marginBottom: "1rem"
  },
  title: {
    fontSize: "1.2rem",
    color: "var(--text-strong)"
  },
  count: {
    minWidth: "2rem",
    height: "2rem",
    display: "grid",
    placeItems: "center",
    borderRadius: "999px",
    background: "var(--accent-soft)",
    color: "var(--accent-strong)",
    fontWeight: 700
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "0.9rem",
    marginBottom: "1.25rem"
  },
  inline: {
    display: "flex",
    gap: "1rem",
    alignItems: "flex-end",
    justifyContent: "space-between",
    flexWrap: "wrap"
  },
  label: {
    display: "flex",
    flexDirection: "column",
    gap: "0.4rem",
    fontSize: "0.9rem",
    fontWeight: 600,
    color: "var(--text-strong)"
  },
  input: {
    width: "8rem",
    padding: "0.7rem 0.8rem",
    borderRadius: "var(--radius-sm)",
    border: "1px solid var(--border-strong)",
    background: "rgba(255,255,255,0.95)"
  },
  helper: {
    color: "var(--text-soft)",
    fontSize: "0.9rem"
  },
  textarea: {
    width: "100%",
    borderRadius: "var(--radius-sm)",
    border: "1px solid var(--border-strong)",
    padding: "0.9rem 1rem",
    fontFamily: "var(--sans)",
    resize: "vertical",
    background: "rgba(255,255,255,0.95)"
  },
  button: {
    alignSelf: "flex-start",
    padding: "0.8rem 1.1rem",
    borderRadius: "999px",
    border: "none",
    background: "var(--text-strong)",
    color: "#fff",
    fontWeight: 700
  },
  error: {
    color: "var(--danger)",
    background: "var(--danger-soft)",
    padding: "0.7rem 0.9rem",
    borderRadius: "var(--radius-sm)",
    border: "1px solid rgba(185, 28, 28, 0.12)"
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem"
  },
  empty: {
    margin: 0,
    color: "var(--text-soft)"
  },
  readOnlyHint: {
    marginBottom: "1rem",
    color: "var(--text-soft)",
    fontSize: "0.92rem",
    background: "rgba(248, 250, 252, 0.95)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-sm)",
    padding: "0.8rem 0.9rem"
  },
  comment: {
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-md)",
    padding: "0.9rem",
    background: "#fff"
  },
  commentMeta: {
    display: "flex",
    justifyContent: "space-between",
    gap: "0.75rem",
    fontSize: "0.85rem",
    color: "var(--text-soft)",
    marginBottom: "0.45rem"
  },
  commentBody: {
    margin: 0,
    whiteSpace: "pre-wrap",
    color: "var(--text-strong)"
  }
};
