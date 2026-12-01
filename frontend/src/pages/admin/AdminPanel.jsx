import { useCallback, useEffect, useState } from "react";
import { authenticatedRequest } from "../../api/apiClient";
import { useAuth } from "../../context/AuthContext";
import "./AdminPanel.css";

/**
 * Platform admin console: review institute / company sign-ups.
 *
 *   GET  /api/admin/organizations?status=&type=
 *   POST /api/admin/organizations/{id}/approve
 *   POST /api/admin/organizations/{id}/reject    { reason }
 *   POST /api/admin/organizations/{id}/suspend   { reason }
 */

const STATUS_TABS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
  { value: "", label: "All" },
];

const TYPE_FILTERS = [
  { value: "", label: "All types" },
  { value: "institute", label: "Institutes" },
  { value: "company", label: "Companies" },
];

// Which actions each status allows (mirrors the backend's allowed_from rules).
const ACTIONS = {
  pending: ["approve", "reject"],
  approved: ["suspend"],
  rejected: ["approve"],
  suspended: ["approve"],
};

const ACTION_LABELS = { approve: "Approve", reject: "Reject", suspend: "Suspend" };

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export default function AdminPanel({ onLogout }) {
  const { user } = useAuth();
  const [status, setStatus] = useState("pending");
  const [type, setType] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  // Result of the last finished request, tagged with the request it answers.
  const [result, setResult] = useState({ key: null, orgs: [], error: "" });
  const [actionError, setActionError] = useState("");
  const [workingId, setWorkingId] = useState(null);

  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (type) params.set("type", type);
  const query = params.toString();
  const requestKey = `${query}#${reloadCount}`;

  useEffect(() => {
    let cancelled = false;
    authenticatedRequest(`/api/admin/organizations${query ? `?${query}` : ""}`)
      .then((orgs) => {
        if (!cancelled) setResult({ key: requestKey, orgs, error: "" });
      })
      .catch((err) => {
        if (!cancelled) {
          setResult({ key: requestKey, orgs: [], error: err?.message || "Could not load organizations." });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [query, requestKey]);

  const loading = result.key !== requestKey;
  const orgs = result.orgs;
  const error = actionError || (loading ? "" : result.error);
  const reload = useCallback(() => setReloadCount((n) => n + 1), []);

  const act = async (org, action) => {
    let body;
    if (action !== "approve") {
      const reason = window.prompt(
        `${ACTION_LABELS[action]} ${org.name}? Optionally give a reason (shown to the organization):`,
        ""
      );
      if (reason === null) return; // cancelled
      body = { reason: reason.trim() || null };
    }

    setWorkingId(org.id);
    setActionError("");
    try {
      await authenticatedRequest(`/api/admin/organizations/${org.id}/${action}`, { method: "POST", body });
      reload();
    } catch (err) {
      setActionError(err?.message || `Could not ${action} ${org.name}.`);
    } finally {
      setWorkingId(null);
    }
  };

  return (
    <div className="adm-page">
      <header className="adm-top">
        <div>
          <p className="adm-eyebrow">Platform admin</p>
          <h1 className="adm-title">Organization approvals</h1>
        </div>
        <div className="adm-user">
          {user?.name && <span>{user.name}</span>}
          <button type="button" className="adm-btn adm-btn--ghost" onClick={onLogout}>Log out</button>
        </div>
      </header>

      <div className="adm-toolbar">
        <div className="adm-tabs" role="tablist" aria-label="Status">
          {STATUS_TABS.map((t) => (
            <button
              key={t.value || "all"}
              type="button"
              role="tab"
              aria-selected={status === t.value}
              className={status === t.value ? "is-active" : ""}
              onClick={() => setStatus(t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <select className="adm-select" value={type} onChange={(e) => setType(e.target.value)} aria-label="Type">
          {TYPE_FILTERS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>

      {error && <p className="adm-error" role="alert">{error}</p>}

      {loading ? (
        <p className="adm-empty">Loading…</p>
      ) : orgs.length === 0 ? (
        <p className="adm-empty">No organizations here.</p>
      ) : (
        <ul className="adm-list">
          {orgs.map((org) => (
            <li key={org.id} className="adm-card">
              <div className="adm-card-main">
                <div className="adm-card-head">
                  <h2>{org.name}</h2>
                  <span className={`adm-pill adm-pill--${org.type}`}>{org.type}</span>
                  <span className={`adm-pill adm-pill--${org.status}`}>{org.status}</span>
                </div>
                <p className="adm-meta">
                  Signed up {formatDate(org.created_at)}
                  {org.reviewed_at && ` · Reviewed ${formatDate(org.reviewed_at)}`}
                  {org.website && (
                    <>
                      {" · "}
                      <a href={org.website} target="_blank" rel="noreferrer noopener">{org.website}</a>
                    </>
                  )}
                </p>
                {org.contacts?.length > 0 && (
                  <p className="adm-meta">
                    Contact: {org.contacts.map((c) => `${c.name}${c.email ? ` <${c.email}>` : ""}`).join(", ")}
                  </p>
                )}
                {org.status_reason && <p className="adm-meta">Reason: {org.status_reason}</p>}
              </div>
              <div className="adm-actions">
                {(ACTIONS[org.status] || []).map((action) => (
                  <button
                    key={action}
                    type="button"
                    className={`adm-btn adm-btn--${action}`}
                    disabled={workingId === org.id}
                    onClick={() => act(org, action)}
                  >
                    {ACTION_LABELS[action]}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
