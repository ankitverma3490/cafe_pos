import { useEffect, useState } from "react";
import {
  LifeBuoy,
  Send,
  Paperclip,
  ChevronDown,
  ChevronUp,
  Clock,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Search,
  RotateCcw,
  PlusCircle
} from "lucide-react";
import CustomDropdown from "../../components/common/CustomDropdown";
import { api } from "../../api/client";
import EmptyState from "../../components/EmptyState";
import PageLoader from "../../components/PageLoader";
import { formatApiError } from "../../utils/apiError";

const isAttachmentLink = (value = "") => /^https?:\/\//i.test(String(value).trim());
const formatAttachmentValue = (value = "") => String(value).trim();

const STATUS_STYLES = {
  OPEN: { label: "Open", bg: "#eff6ff", color: "#1d4ed8", border: "#bfdbfe" },
  PENDING: { label: "Pending", bg: "#fffbeb", color: "#b45309", border: "#fde68a" },
  IN_PROGRESS: { label: "In Progress", bg: "#f0f9ff", color: "#0369a1", border: "#bae6fd" },
  RESOLVED: { label: "Resolved", bg: "#ecfdf5", color: "#047857", border: "#a7f3d0" },
  CLOSED: { label: "Closed", bg: "#f1f5f9", color: "#475569", border: "#cbd5e1" }
};

const PRIORITY_STYLES = {
  HIGH: { label: "High", bg: "#fef2f2", color: "#b91c1c", border: "#fecaca" },
  MEDIUM: { label: "Medium", bg: "#fffbeb", color: "#b45309", border: "#fde68a" },
  LOW: { label: "Low", bg: "#f8fafc", color: "#475569", border: "#e2e8f0" }
};

const EVENT_LABELS = {
  CREATED: "Ticket created",
  REPLY_SENT: "Reply sent",
  STATUS_CHANGED: "Status updated",
  ASSIGNED: "Agent assigned",
  NOTE_ADDED: "Note added"
};

const formatDateTime = (value) => {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return String(value);
  }
};

export default function SupportTicketsPage() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ title: "", category: "", priority: "MEDIUM", description: "", attachmentUrl: "" });
  const [filters, setFilters] = useState({ q: "", status: "", priority: "" });
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyAttachments, setReplyAttachments] = useState({});
  const [showAttachmentFor, setShowAttachmentFor] = useState({});
  const [expandedHistory, setExpandedHistory] = useState({});
  const [status, setStatus] = useState({ loading: true, error: "", success: "" });
  const [submitting, setSubmitting] = useState(false);

  const load = async (activeFilters = filters) => {
    const response = await api.get("/owner/support-tickets", {
      params: {
        q: activeFilters.q || undefined,
        status: activeFilters.status || undefined,
        priority: activeFilters.priority || undefined
      }
    });
    setRows(Array.isArray(response.data) ? response.data : []);
  };

  useEffect(() => {
    let active = true;
    setStatus((current) => ({ ...current, loading: true, error: "" }));
    api.get("/owner/support-tickets", {
      params: {
        q: filters.q || undefined,
        status: filters.status || undefined,
        priority: filters.priority || undefined
      }
    })
      .then((response) => {
        if (!active) return;
        setRows(Array.isArray(response.data) ? response.data : []);
        setStatus((current) => ({ ...current, loading: false }));
      })
      .catch((error) => {
        if (!active) return;
        setStatus({ loading: false, error: formatApiError(error, "Could not load support tickets"), success: "" });
      });
    return () => {
      active = false;
    };
  }, [filters.q, filters.status, filters.priority]);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      setStatus((current) => ({ ...current, error: "Title and description are required.", success: "" }));
      return;
    }
    setSubmitting(true);
    setStatus((current) => ({ ...current, error: "", success: "" }));
    try {
      await api.post("/owner/support-tickets", form);
      setForm({ title: "", category: "", priority: "MEDIUM", description: "", attachmentUrl: "" });
      await load();
      setStatus((current) => ({ ...current, error: "", success: "Support ticket submitted successfully." }));
    } catch (error) {
      setStatus((current) => ({ ...current, error: formatApiError(error, "Could not create support ticket"), success: "" }));
    } finally {
      setSubmitting(false);
    }
  };

  const sendReply = async (ticketId) => {
    const message = (replyDrafts[ticketId] || "").trim();
    if (!message) return;
    setStatus((current) => ({ ...current, error: "", success: "" }));
    try {
      await api.post(`/owner/support-tickets/${ticketId}/messages`, {
        message,
        attachmentUrl: replyAttachments[ticketId] || ""
      });
      setReplyDrafts((current) => ({ ...current, [ticketId]: "" }));
      setReplyAttachments((current) => ({ ...current, [ticketId]: "" }));
      setShowAttachmentFor((current) => ({ ...current, [ticketId]: false }));
      await load();
      setStatus((current) => ({ ...current, error: "", success: "Reply sent to support team." }));
    } catch (error) {
      setStatus((current) => ({ ...current, error: formatApiError(error, "Could not send reply"), success: "" }));
    }
  };

  return (
    <div className="page-shell" style={{ maxWidth: 1400, margin: "0 auto" }}>
      {/* Header Banner */}
      <div
        style={{
          background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
          color: "#fff",
          borderRadius: 20,
          padding: "24px 28px",
          marginBottom: 24,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 46, height: 46, borderRadius: 14, background: "rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <LifeBuoy size={24} color="#38bdf8" />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 800, color: "#f8fafc", letterSpacing: "-0.02em" }}>
              Support Helpdesk
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: "0.9rem", color: "#94a3b8" }}>
              Raise operational issues and track real-time responses from the TeaMax Franchise support team.
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <span style={{ padding: "6px 14px", borderRadius: 999, background: "rgba(56,189,248,0.15)", border: "1px solid rgba(56,189,248,0.3)", color: "#7dd3fc", fontSize: 12, fontWeight: 700 }}>
            {rows.length} {rows.length === 1 ? "Ticket" : "Tickets"}
          </span>
        </div>
      </div>

      {/* Main Split Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(320px, 380px) minmax(0, 1fr)", gap: 24, alignItems: "start" }}>
        {/* Left: Raise a Ticket */}
        <div className="panel-card" style={{ padding: 24, borderRadius: 18, border: "1px solid #e2e8f0", boxShadow: "0 4px 16px rgba(15,23,42,0.04)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18, paddingBottom: 14, borderBottom: "1px solid #f1f5f9" }}>
            <PlusCircle size={18} color="#0f766e" />
            <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: "#0f172a" }}>Raise a Ticket</h3>
          </div>

          <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.04em" }}>Title *</span>
              <input
                value={form.title}
                placeholder="Brief summary of the issue"
                onChange={(event) => setForm({ ...form, title: event.target.value })}
              />
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.04em" }}>Category</span>
                <input
                  value={form.category}
                  placeholder="POS, Billing, Menu..."
                  onChange={(event) => setForm({ ...form, category: event.target.value })}
                />
              </label>
              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.04em" }}>Priority</span>
                <CustomDropdown value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </CustomDropdown>
              </label>
            </div>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.04em" }}>Description *</span>
              <textarea
                rows="4"
                value={form.description}
                placeholder="Describe what happened and how we can help..."
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.04em" }}>Attachment URL (Optional)</span>
              <input
                value={form.attachmentUrl}
                placeholder="https://..."
                onChange={(event) => setForm({ ...form, attachmentUrl: event.target.value })}
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              style={{
                marginTop: 4,
                padding: "11px 18px",
                borderRadius: 10,
                background: "#0f172a",
                color: "#fff",
                fontWeight: 700,
                fontSize: 14,
                border: "none",
                cursor: submitting ? "not-allowed" : "pointer",
                opacity: submitting ? 0.7 : 1
              }}
            >
              {submitting ? "Submitting..." : "Submit Ticket"}
            </button>
          </form>

          {status.error && (
            <div style={{ marginTop: 14, padding: "10px 12px", borderRadius: 10, background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
              <AlertCircle size={15} /> {status.error}
            </div>
          )}
          {status.success && (
            <div style={{ marginTop: 14, padding: "10px 12px", borderRadius: 10, background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#047857", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
              <CheckCircle2 size={15} /> {status.success}
            </div>
          )}
        </div>

        {/* Right: Ticket Queue */}
        <div className="panel-card" style={{ padding: 24, borderRadius: 18, border: "1px solid #e2e8f0", boxShadow: "0 4px 16px rgba(15,23,42,0.04)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: "#0f172a" }}>Ticket Queue</h3>
          </div>

          {/* Filter Bar */}
          <div style={{ display: "grid", gridTemplateColumns: "minmax(160px, 1.6fr) 1fr 1fr auto", gap: 10, alignItems: "end", marginBottom: 20, paddingBottom: 18, borderBottom: "1px solid #f1f5f9" }}>
            <label style={{ display: "grid", gap: 5, margin: 0 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.04em" }}>Search</span>
              <div style={{ position: "relative" }}>
                <Search size={14} color="#94a3b8" style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                <input
                  value={filters.q}
                  placeholder="Search tickets..."
                  style={{ paddingLeft: 32 }}
                  onChange={(event) => setFilters((current) => ({ ...current, q: event.target.value }))}
                />
              </div>
            </label>
            <label style={{ display: "grid", gap: 5, margin: 0 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.04em" }}>Status</span>
              <CustomDropdown value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}>
                <option value="">All statuses</option>
                <option value="OPEN">Open</option>
                <option value="PENDING">Pending</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </CustomDropdown>
            </label>
            <label style={{ display: "grid", gap: 5, margin: 0 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.04em" }}>Priority</span>
              <CustomDropdown value={filters.priority} onChange={(event) => setFilters((current) => ({ ...current, priority: event.target.value }))}>
                <option value="">All priorities</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </CustomDropdown>
            </label>
            <button
              type="button"
              className="secondary-button"
              style={{ height: 42, padding: "0 14px", display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}
              onClick={() => setFilters({ q: "", status: "", priority: "" })}
            >
              <RotateCcw size={13} /> Reset
            </button>
          </div>

          {status.loading ? (
            <PageLoader compact title="Loading support queue" message="Pulling ticket status and conversation history..." />
          ) : !rows.length ? (
            <EmptyState title="No support tickets yet" message="Create your first ticket on the left to get help with POS, billing, or setup." />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              {rows.map((row) => {
                const st = STATUS_STYLES[row.status] || { label: row.status, bg: "#f1f5f9", color: "#475569", border: "#cbd5e1" };
                const pr = PRIORITY_STYLES[row.priority] || PRIORITY_STYLES.MEDIUM;
                const messages = row.messages || [];
                const events = row.events || [];
                const historyOpen = Boolean(expandedHistory[row.id]);
                const attachOpen = Boolean(showAttachmentFor[row.id]);

                return (
                  <div
                    key={row.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: 16,
                      background: "#fff",
                      overflow: "hidden"
                    }}
                  >
                    {/* Ticket Header */}
                    <div style={{ padding: "16px 20px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <h4 style={{ margin: 0, fontSize: "1rem", fontWeight: 800, color: "#0f172a" }}>{row.title}</h4>
                          <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 9px", borderRadius: 999, background: pr.bg, color: pr.color, border: `1px solid ${pr.border}` }}>
                            {pr.label}
                          </span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6, fontSize: 12, color: "#64748b" }}>
                          <span>{row.category || "General"}</span>
                          <span>•</span>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <Clock size={12} /> {formatDateTime(row.createdAt)}
                          </span>
                          {row.assignedAgentName && (
                            <>
                              <span>•</span>
                              <span>Agent: <strong style={{ color: "#334155" }}>{row.assignedAgentName}</strong></span>
                            </>
                          )}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "5px 12px",
                          borderRadius: 999,
                          background: st.bg,
                          color: st.color,
                          border: `1px solid ${st.border}`,
                          letterSpacing: "0.02em",
                          whiteSpace: "nowrap"
                        }}
                      >
                        {st.label}
                      </span>
                    </div>

                    {/* Ticket Body */}
                    <div style={{ padding: "16px 20px" }}>
                      <p style={{ margin: "0 0 14px", fontSize: 14, color: "#334155", lineHeight: 1.6 }}>
                        {row.description}
                      </p>

                      {row.internalNote && (
                        <div style={{ marginBottom: 14, padding: "10px 14px", borderRadius: 10, background: "#fffbeb", border: "1px solid #fde68a", fontSize: 13, color: "#92400e" }}>
                          <strong>Support Note:</strong> {row.internalNote}
                        </div>
                      )}

                      {/* Conversation Thread */}
                      {messages.length > 0 && (
                        <div style={{ marginBottom: 14 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                            <MessageSquare size={12} /> Conversation ({messages.length})
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            {messages.map((message) => {
                              const isSupport = message.authorType === "SUPER_ADMIN" || message.authorType === "SUPPORT";
                              return (
                                <div
                                  key={message.id}
                                  style={{
                                    padding: "12px 14px",
                                    borderRadius: 12,
                                    background: isSupport ? "#f0fdfa" : "#f8fafc",
                                    border: `1px solid ${isSupport ? "#99f6e4" : "#e2e8f0"}`
                                  }}
                                >
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 6 }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                      <strong style={{ fontSize: 13, color: "#0f172a" }}>{message.authorName}</strong>
                                      <span
                                        style={{
                                          fontSize: 10,
                                          fontWeight: 700,
                                          padding: "2px 8px",
                                          borderRadius: 999,
                                          background: isSupport ? "#0f766e" : "#e2e8f0",
                                          color: isSupport ? "#fff" : "#475569"
                                        }}
                                      >
                                        {isSupport ? "Support Team" : "You"}
                                      </span>
                                    </div>
                                    <span style={{ fontSize: 11, color: "#64748b" }}>{formatDateTime(message.createdAt)}</span>
                                  </div>
                                  <p style={{ margin: 0, fontSize: 13.5, color: "#1e293b", lineHeight: 1.55 }}>{message.message}</p>
                                  {message.attachmentUrl && (
                                    <div style={{ marginTop: 8, fontSize: 12, color: "#0f766e" }}>
                                      <Paperclip size={12} style={{ display: "inline", marginRight: 4 }} />
                                      {isAttachmentLink(message.attachmentUrl) ? (
                                        <a href={formatAttachmentValue(message.attachmentUrl)} target="_blank" rel="noreferrer" style={{ color: "#0f766e", fontWeight: 600 }}>
                                          View attachment
                                        </a>
                                      ) : (
                                        formatAttachmentValue(message.attachmentUrl)
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Collapsible Activity Timeline */}
                      {events.length > 0 && (
                        <div style={{ marginBottom: row.status !== "CLOSED" ? 14 : 0 }}>
                          <button
                            type="button"
                            onClick={() => setExpandedHistory((curr) => ({ ...curr, [row.id]: !curr[row.id] }))}
                            style={{
                              background: "none",
                              border: "none",
                              padding: "4px 0",
                              fontSize: 12,
                              fontWeight: 600,
                              color: "#64748b",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4
                            }}
                          >
                            {historyOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            Activity history ({events.length})
                          </button>

                          {historyOpen && (
                            <div style={{ marginTop: 8, paddingLeft: 12, borderLeft: "2px solid #e2e8f0", display: "flex", flexDirection: "column", gap: 8 }}>
                              {events.map((event) => (
                                <div key={event.id} style={{ fontSize: 12, color: "#475569", display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                                  <span>
                                    <strong style={{ color: "#0f172a" }}>{EVENT_LABELS[event.eventType] || event.eventType}</strong>
                                    {event.details ? ` — ${event.details}` : ""}
                                    {event.actorName ? <span style={{ color: "#94a3b8" }}> ({event.actorName})</span> : null}
                                  </span>
                                  <span style={{ color: "#94a3b8", whiteSpace: "nowrap" }}>{formatDateTime(event.createdAt)}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Reply Box */}
                      {row.status !== "CLOSED" && (
                        <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid #f1f5f9" }}>
                          <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
                            <textarea
                              rows="2"
                              value={replyDrafts[row.id] || ""}
                              placeholder="Write a reply to support..."
                              style={{ flex: 1, margin: 0, resize: "vertical", minHeight: 44 }}
                              onChange={(event) => setReplyDrafts((current) => ({ ...current, [row.id]: event.target.value }))}
                            />
                            <button
                              type="button"
                              title="Attach file URL"
                              onClick={() => setShowAttachmentFor((curr) => ({ ...curr, [row.id]: !curr[row.id] }))}
                              style={{
                                height: 42,
                                width: 42,
                                borderRadius: 10,
                                border: "1px solid #cbd5e1",
                                background: attachOpen ? "#eff6ff" : "#f8fafc",
                                color: attachOpen ? "#1d4ed8" : "#475569",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: "pointer",
                                flexShrink: 0
                              }}
                            >
                              <Paperclip size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => sendReply(row.id)}
                              disabled={!(replyDrafts[row.id] || "").trim()}
                              style={{
                                height: 42,
                                padding: "0 16px",
                                borderRadius: 10,
                                border: "none",
                                background: (replyDrafts[row.id] || "").trim() ? "#0f172a" : "#cbd5e1",
                                color: "#fff",
                                fontWeight: 700,
                                fontSize: 13,
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                                cursor: (replyDrafts[row.id] || "").trim() ? "pointer" : "not-allowed",
                                whiteSpace: "nowrap",
                                flexShrink: 0
                              }}
                            >
                              <Send size={14} /> Send
                            </button>
                          </div>
                          {attachOpen && (
                            <input
                              value={replyAttachments[row.id] || ""}
                              placeholder="Paste attachment URL (https://...)"
                              onChange={(event) => setReplyAttachments((current) => ({ ...current, [row.id]: event.target.value }))}
                              style={{ marginTop: 8, width: "100%" }}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
