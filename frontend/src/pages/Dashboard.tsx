import { useCallback, useEffect, useState, type CSSProperties } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import type { Submission, SubmissionStatus } from "../types";
import { getApiErrorMessage } from "../utils/apiError";

function Dashboard() {
  const [data, setData] = useState<Submission[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<SubmissionStatus | "all">("all");
  const [error, setError] = useState("");
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
    try {
      const url = user?.role === "reviewer" ? "/submissions" : "/submissions/my";
      const res = await api.get<Submission[]>(url);
      setData(res.data);
      setError("");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load submissions"));
    }
  };

  const updateStatus = async (id: string, status: Exclude<SubmissionStatus, "pending">) => {
    try {
      await api.put(`/submissions/${id}/status`, { status });
      void fetchData();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update status"));
    }
  }, [user?.role]);

  useEffect(() => {
    if (user) {
      void fetchData();
    }
  }, [fetchData, user]);

  if (!user) return <p style={styles.message}>Please login</p>;

  const filteredData = data.filter((item) => {
    const search = query.trim().toLowerCase();
    const matchesSearch =
      search.length === 0 ||
      item.language.toLowerCase().includes(search) ||
      item.authorName.toLowerCase().includes(search) ||
      item.reviewerName?.toLowerCase().includes(search) ||
      item.code.toLowerCase().includes(search);

    const matchesStatus = statusFilter === "all" || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div style={styles.page}>
      <div style={styles.shell}>
        <div style={styles.header}>
          <div>
            <p style={styles.kicker}>Code review workspace</p>
            <h1 style={styles.title}>Dashboard</h1>
            <p style={styles.subtitle}>
              {user.role === "reviewer"
                ? "Review submissions, leave comments, and approve or reject changes."
                : "Track your submissions and see review outcomes in one place."}
            </p>
          </div>
          <div style={styles.actions}>
            <button onClick={() => navigate("/editor")} style={styles.primaryBtn}>
              Open Editor
            </button>
            <button onClick={logout} style={styles.secondaryBtn}>
              Logout
            </button>
          </div>
        </div>

        <div style={styles.filters}>
          <div style={styles.searchGroup}>
            <label style={styles.filterLabel}>Search</label>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by language, author, or code"
              style={styles.searchInput}
            />
          </div>

          <div style={styles.searchGroup}>
            <label style={styles.filterLabel}>Status</label>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as SubmissionStatus | "all")
              }
              style={styles.searchInput}
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}

        <div style={styles.grid}>
          {filteredData.map((item) => (
            <article key={item._id} style={styles.card}>
              <div style={styles.cardTop}>
                <div>
                  <h3 style={styles.cardTitle}>{item.language}</h3>
                  <p style={styles.meta}>Author: {item.authorName}</p>
                </div>
                <span style={getStatusStyle(item.status)}>{item.status}</span>
              </div>

              <pre style={styles.code}>{item.code}</pre>

              <div style={styles.cardFooter}>
                {item.reviewerName && <p style={styles.meta}>Reviewed by: {item.reviewerName}</p>}
                {user.role === "reviewer" ? (
                  <div style={styles.reviewActions}>
                    <button
                      onClick={() => navigate(`/submissions/${item._id}`)}
                      style={styles.viewBtn}
                    >
                      Open review
                    </button>
                    <button
                      onClick={() => updateStatus(item._id, "approved")}
                      style={styles.approveBtn}
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => updateStatus(item._id, "rejected")}
                      style={styles.rejectBtn}
                    >
                      Reject
                    </button>
                  </div>
                ) : (
                  <div style={styles.reviewActions}>
                    <button
                      onClick={() => navigate(`/submissions/${item._id}`)}
                      style={styles.viewBtn}
                    >
                      View feedback
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>

        {filteredData.length === 0 && (
          <div style={styles.emptyState}>
            <h3 style={styles.emptyTitle}>No submissions found</h3>
            <p style={styles.emptyText}>
              Try a different search term or status filter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;

const getStatusStyle = (status: SubmissionStatus): CSSProperties => {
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
    color: colors[status],
    background: backgrounds[status],
    border: "1px solid rgba(148, 163, 184, 0.15)",
    fontWeight: 700,
    padding: "0.35rem 0.7rem",
    borderRadius: "999px",
    textTransform: "capitalize"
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
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: "1rem",
    flexWrap: "wrap",
    marginBottom: "1.5rem",
    padding: "1.2rem 0 0.25rem"
  },
  kicker: {
    fontSize: "0.82rem",
    fontWeight: 700,
    letterSpacing: "0.14em",
    textTransform: "uppercase",
    color: "var(--text-soft)",
    marginBottom: "0.45rem"
  },
  title: {
    fontSize: "2.2rem",
    letterSpacing: "-0.05em",
    color: "var(--text-strong)"
  },
  subtitle: {
    marginTop: "0.55rem",
    color: "var(--text-soft)",
    maxWidth: "62ch"
  },
  actions: {
    display: "flex",
    gap: "0.75rem",
    flexWrap: "wrap"
  },
  filters: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "1rem",
    marginBottom: "1rem"
  },
  searchGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "0.45rem"
  },
  filterLabel: {
    fontSize: "0.85rem",
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--text-soft)"
  },
  searchInput: {
    padding: "0.85rem 1rem",
    border: "1px solid var(--border-strong)",
    borderRadius: "999px",
    background: "rgba(255,255,255,0.85)",
    color: "var(--text-strong)"
  },
  errorBox: {
    background: "var(--danger-soft)",
    color: "var(--danger)",
    padding: "0.85rem 1rem",
    borderRadius: "var(--radius-sm)",
    border: "1px solid rgba(185, 28, 28, 0.12)",
    marginBottom: "1rem"
  },
  primaryBtn: {
    padding: "0.85rem 1.2rem",
    backgroundColor: "var(--accent)",
    color: "#fff",
    border: "none",
    borderRadius: "999px",
    fontWeight: 700
  },
  secondaryBtn: {
    padding: "0.85rem 1.2rem",
    backgroundColor: "rgba(255,255,255,0.7)",
    color: "var(--text-strong)",
    border: "1px solid var(--border-strong)",
    borderRadius: "999px",
    fontWeight: 700
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "1rem"
  },
  card: {
    background: "var(--surface)",
    backdropFilter: "blur(18px)",
    border: "1px solid rgba(255, 255, 255, 0.72)",
    borderRadius: "var(--radius-lg)",
    boxShadow: "var(--shadow-md)",
    padding: "1.25rem",
    display: "flex",
    flexDirection: "column",
    gap: "1rem"
  },
  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "1rem"
  },
  cardTitle: {
    fontSize: "1.15rem",
    color: "var(--text-strong)",
    marginBottom: "0.25rem"
  },
  code: {
    background: "rgba(248, 250, 252, 0.95)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-md)",
    padding: "1rem",
    maxHeight: "14rem",
    overflow: "auto",
    fontSize: "0.88rem",
    lineHeight: 1.55,
    fontFamily: "var(--mono)"
  },
  meta: {
    fontSize: "0.9rem",
    color: "var(--text-soft)",
    marginTop: "0.2rem"
  },
  cardFooter: {
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem"
  },
  reviewActions: {
    display: "flex",
    gap: "0.5rem",
    flexWrap: "wrap"
  },
  approveBtn: {
    padding: "0.65rem 0.95rem",
    backgroundColor: "var(--success)",
    color: "#fff",
    border: "none",
    borderRadius: "999px",
    fontWeight: 700
  },
  rejectBtn: {
    padding: "0.65rem 0.95rem",
    backgroundColor: "var(--danger)",
    color: "#fff",
    border: "none",
    borderRadius: "999px",
    fontWeight: 700
  },
  viewBtn: {
    padding: "0.65rem 0.95rem",
    backgroundColor: "var(--text-strong)",
    color: "#fff",
    border: "none",
    borderRadius: "999px",
    fontWeight: 700
  },
  message: {
    textAlign: "center",
    marginTop: "3rem",
    fontSize: "1.1rem",
    color: "var(--text-soft)"
  },
  emptyState: {
    marginTop: "1.25rem",
    padding: "1.25rem",
    borderRadius: "var(--radius-lg)",
    border: "1px dashed var(--border-strong)",
    background: "rgba(255,255,255,0.68)",
    textAlign: "center"
  },
  emptyTitle: {
    color: "var(--text-strong)",
    marginBottom: "0.35rem"
  },
  emptyText: {
    color: "var(--text-soft)"
  }
};
