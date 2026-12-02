import { useEffect, useState } from "react";
import {
  approveOrganization,
  getAdminStats,
  getAuditLogs,
  getOrganizations,
  getUsers,
  rejectOrganization,
  reviewChallenge,
  suspendOrganization,
  updateUserRole,
  updateUserStatus,
} from "../../api/adminClient";
import { useAuth } from "../../context/AuthContext";
import scoutyImg from "../../assets/scouty.png";
import "./AdminPanel.css";

/**
 * Platform admin console.
 *
 * Signed in (onLogout passed): every tab uses the live /api/admin API.
 * Preview (/?admin, no login): shows sample data and makes no API calls.
 *
 * Challenge Approvals is still a preview: challenges have no approval
 * status in the database yet (see review_challenge in routers/admin.py).
 */

// --- Preview data -----------------------------------------------------------

const SAMPLE_STATS = {
  total_users: 267,
  active_users: 194,
  total_organizations: 14,
  approved_organizations: 11,
  pending_organizations: 2,
  total_challenges: 28,
};

const SAMPLE_ORGS = [
  {
    id: "sample-1", name: "Padre Conceição College of Engineering", type: "institute", status: "approved",
    website: "https://pccegoa.edu.in", created_at: "2026-11-02T10:00:00Z",
    contacts: [{ id: "c1", name: "R. Naik", email: "admin@pccegoa.edu.in", is_active: true }],
  },
  {
    id: "sample-2", name: "Persistent Systems Innovation Lab", type: "company", status: "pending",
    website: "https://persistent.com", created_at: "2026-11-28T10:00:00Z",
    contacts: [{ id: "c2", name: "A. Kulkarni", email: "challenges@persistent.com", is_active: true }],
  },
  {
    id: "sample-3", name: "Goa Tech Hub Incubator", type: "institute", status: "pending",
    website: null, created_at: "2026-11-30T10:00:00Z",
    contacts: [{ id: "c3", name: "S. Fernandes", email: "contact@goatechhub.org", is_active: true }],
  },
];

const SAMPLE_CHALLENGES = [
  {
    id: 101,
    title: "AI-Driven Smart Grid Load Forecasting",
    company: "Persistent Systems",
    category: "AI & Sustainability",
    difficulty: "Graduate",
    status: "pending",
    summary: "Build a time-series ML model predicting regional peak energy demand with <5% MAPE.",
  },
  {
    id: 102,
    title: "Zero-Waste Campus Logistics Tracker",
    company: "EcoGoa Enterprises",
    category: "Smart Cities",
    difficulty: "Grade 11-12",
    status: "pending",
    summary: "Design a mobile-first waste sorting and route optimization workflow for college campuses.",
  },
];

const DEFAULT_CATEGORIES = ["Artificial Intelligence", "Sustainability", "Robotics & IoT", "FinTech", "Healthcare", "Smart Cities"];

// --- Labels -----------------------------------------------------------------

// Values must match the backend's UserRole.
const ROLE_OPTIONS = [
  { value: "student", label: "Student" },
  { value: "mentor", label: "Mentor" },
  { value: "institute", label: "Institution" },
  { value: "company", label: "Company" },
  { value: "admin", label: "Admin" },
];

const ORG_STATUS_FILTERS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
  { value: "", label: "All Statuses" },
];

// Which actions each organization status allows (mirrors the backend rules).
const ORG_ACTIONS = {
  pending: ["approve", "reject"],
  approved: ["suspend"],
  rejected: ["approve"],
  suspended: ["approve"],
};

const ORG_ACTION_LABELS = { approve: "Approve", reject: "Reject", suspend: "Suspend" };

const STATUS_PILL = {
  approved: "active",
  pending: "pending",
  rejected: "inactive",
  suspended: "inactive",
};

function typeLabel(type) {
  return type === "institute" ? "Institution" : type === "company" ? "Company" : type;
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

// Audit details are stored as JSON; show them as readable "key: value" text.
function formatDetails(details) {
  if (details == null || details === "") return "—";
  if (typeof details !== "object") return String(details);
  const parts = Object.entries(details)
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .map(([key, value]) => `${key}: ${typeof value === "object" ? JSON.stringify(value) : value}`);
  return parts.length ? parts.join(" · ") : "—";
}

export default function AdminPanel({ onLogout }) {
  const isPreview = !onLogout;
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [workingId, setWorkingId] = useState(null);
  // Bumped after every change so the affected lists reload.
  const [reloadCount, setReloadCount] = useState(0);
  const reload = () => setReloadCount((n) => n + 1);

  const [stats, setStats] = useState(isPreview ? SAMPLE_STATS : null);

  const [orgs, setOrgs] = useState(isPreview ? SAMPLE_ORGS : []);
  const [pendingOrgs, setPendingOrgs] = useState(isPreview ? SAMPLE_ORGS.filter((o) => o.status === "pending") : []);
  const [orgStatusFilter, setOrgStatusFilter] = useState("pending");
  const [orgTypeFilter, setOrgTypeFilter] = useState("all");

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const [challenges, setChallenges] = useState(SAMPLE_CHALLENGES);
  const [feedbackMap, setFeedbackMap] = useState({});

  const [auditLogs, setAuditLogs] = useState([]);

  // Master Data state (BRD 13.2) — local only, not saved to the backend yet.
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [newCategory, setNewCategory] = useState("");
  const [xpMultiplier, setXpMultiplier] = useState(1.0);

  const fail = (err) => setError(err?.message || "Something went wrong. Please try again.");

  // --- Loading ----------------------------------------------------------------

  useEffect(() => {
    if (isPreview) return undefined;
    let cancelled = false;
    getAdminStats()
      .then((data) => !cancelled && setStats(data))
      .catch((err) => !cancelled && fail(err));
    getOrganizations("pending")
      .then((data) => !cancelled && setPendingOrgs(data))
      .catch((err) => !cancelled && fail(err));
    return () => {
      cancelled = true;
    };
  }, [isPreview, reloadCount]);

  useEffect(() => {
    if (isPreview || activeTab !== "orgs") return undefined;
    let cancelled = false;
    const type = orgTypeFilter === "all" ? undefined : orgTypeFilter;
    getOrganizations(orgStatusFilter, type)
      .then((data) => !cancelled && setOrgs(data))
      .catch((err) => !cancelled && fail(err));
    return () => {
      cancelled = true;
    };
  }, [isPreview, activeTab, orgStatusFilter, orgTypeFilter, reloadCount]);

  useEffect(() => {
    if (isPreview || activeTab !== "users") return undefined;
    let cancelled = false;
    getUsers(roleFilter, search)
      .then((data) => !cancelled && setUsers(data))
      .catch((err) => !cancelled && fail(err));
    return () => {
      cancelled = true;
    };
  }, [isPreview, activeTab, search, roleFilter, reloadCount]);

  useEffect(() => {
    if (isPreview || activeTab !== "audit") return undefined;
    let cancelled = false;
    getAuditLogs()
      .then((data) => !cancelled && setAuditLogs(data))
      .catch((err) => !cancelled && fail(err));
    return () => {
      cancelled = true;
    };
  }, [isPreview, activeTab, reloadCount]);

  // --- Actions ----------------------------------------------------------------

  const run = async (id, task, successText) => {
    setWorkingId(id);
    setError("");
    setNotice("");
    try {
      await task();
      if (successText) setNotice(successText);
      reload();
    } catch (err) {
      fail(err);
    } finally {
      setWorkingId(null);
    }
  };

  const handleOrgAction = (org, action) => {
    if (isPreview) {
      const next = { approve: "approved", reject: "rejected", suspend: "suspended" }[action];
      const update = (list) => list.map((o) => (o.id === org.id ? { ...o, status: next } : o));
      setOrgs(update);
      setPendingOrgs((list) => update(list).filter((o) => o.status === "pending"));
      return;
    }

    let reason;
    if (action !== "approve") {
      reason = window.prompt(
        `${ORG_ACTION_LABELS[action]} ${org.name}? Optionally give a reason (shown to the organization):`,
        ""
      );
      if (reason === null) return; // cancelled
    }

    const call = {
      approve: () => approveOrganization(org.id),
      reject: () => rejectOrganization(org.id, reason?.trim()),
      suspend: () => suspendOrganization(org.id, reason?.trim()),
    }[action];

    const done = { approve: "approved", reject: "rejected", suspend: "suspended" }[action];
    run(org.id, call, `${org.name} ${done}.`);
  };

  const handleToggleStatus = (u) => {
    if (isPreview) return;
    const next = u.is_active === false;
    run(u.id, () => updateUserStatus(u.id, next), `${u.name} ${next ? "activated" : "deactivated"}.`);
  };

  const handleRoleChange = (u, newRole) => {
    if (isPreview || newRole === u.role) return;
    run(u.id, () => updateUserRole(u.id, newRole), `${u.name} is now ${ROLE_OPTIONS.find((r) => r.value === newRole)?.label ?? newRole}.`);
  };

  const handleChallengeDecision = async (challengeId, decision) => {
    const feedback = feedbackMap[challengeId] || "";
    if (!isPreview) {
      try {
        await reviewChallenge(challengeId, decision, feedback);
      } catch {
        // Sample challenge IDs don't exist on the backend; keep the preview working.
      }
    }
    setChallenges((prev) => prev.map((c) => (c.id === challengeId ? { ...c, status: decision } : c)));
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    const trimmed = newCategory.trim();
    if (trimmed && !categories.includes(trimmed)) {
      setCategories([...categories, trimmed]);
      setNewCategory("");
    }
  };

  // In preview the filters run on the sample list; live, the API already filtered.
  const visibleOrgs = isPreview
    ? orgs.filter(
        (o) =>
          (!orgStatusFilter || o.status === orgStatusFilter) &&
          (orgTypeFilter === "all" || o.type === orgTypeFilter)
      )
    : orgs;

  const pendingOrgCount = stats?.pending_organizations ?? pendingOrgs.length;

  const orgActions = (org) => (
    <div className="admin-row-actions">
      {(ORG_ACTIONS[org.status] || []).map((action) => (
        <button
          key={action}
          type="button"
          className={action === "approve" ? "btn-approve" : action === "reject" || action === "suspend" ? "btn-reject" : "btn-action"}
          disabled={workingId === org.id}
          onClick={() => handleOrgAction(org, action)}
        >
          {ORG_ACTION_LABELS[action]}
        </button>
      ))}
    </div>
  );

  const contactOf = (org) => {
    const c = org.contacts?.[0];
    if (!c) return "—";
    return c.email ? `${c.name} · ${c.email}` : c.name;
  };

  return (
    <div className="admin-layout">
      {/* LEFT SIDEBAR */}
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon">⚡</div>
          <div>
            <h3>Admin Panel</h3>
            <p>System Workspace</p>
          </div>
        </div>

        <div className="sidebar-group">
          <span className="sidebar-heading">OVERVIEW</span>
          <button
            type="button"
            className={`sidebar-link ${activeTab === "dashboard" ? "active" : ""}`}
            onClick={() => setActiveTab("dashboard")}
          >
            <span className="nav-icon">📊</span> Dashboard
          </button>
        </div>

        <div className="sidebar-group">
          <span className="sidebar-heading">GOVERNANCE & MANAGE</span>
          <button
            type="button"
            className={`sidebar-link ${activeTab === "users" ? "active" : ""}`}
            onClick={() => setActiveTab("users")}
          >
            <span className="nav-icon">👥</span> Users
          </button>
          <button
            type="button"
            className={`sidebar-link ${activeTab === "orgs" ? "active" : ""}`}
            onClick={() => setActiveTab("orgs")}
          >
            <span className="nav-icon">🏢</span> Organizations
            {pendingOrgCount > 0 && <span className="sidebar-badge">{pendingOrgCount}</span>}
          </button>
          <button
            type="button"
            className={`sidebar-link ${activeTab === "challenges" ? "active" : ""}`}
            onClick={() => setActiveTab("challenges")}
          >
            <span className="nav-icon">🎯</span> Challenge Approvals
          </button>
        </div>

        <div className="sidebar-group">
          <span className="sidebar-heading">SECURITY & MASTER DATA</span>
          <button
            type="button"
            className={`sidebar-link ${activeTab === "audit" ? "active" : ""}`}
            onClick={() => setActiveTab("audit")}
          >
            <span className="nav-icon">📜</span> Audit Logs
          </button>
          <button
            type="button"
            className={`sidebar-link ${activeTab === "settings" ? "active" : ""}`}
            onClick={() => setActiveTab("settings")}
          >
            <span className="nav-icon">⚙️</span> Master Data
          </button>
        </div>

        <div className="sidebar-group">
          <span className="sidebar-heading">MULTI-TENANT VIEWS</span>
          <a href="/?institute" className="sidebar-link" style={{ textDecoration: "none" }}>
            <span className="nav-icon">🏫</span> Institution View
          </a>
          <a href="/?company" className="sidebar-link" style={{ textDecoration: "none" }}>
            <span className="nav-icon">💼</span> Company View
          </a>
        </div>

        {onLogout && (
          <div className="sidebar-group admin-sidebar-footer">
            {user?.name && <span className="admin-signed-in">Signed in as <strong>{user.name}</strong></span>}
            <button type="button" className="sidebar-link" onClick={onLogout}>
              <span className="nav-icon">🚪</span> Log out
            </button>
          </div>
        )}
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="admin-main">
        {isPreview && (
          <p className="admin-banner" role="note">
            Preview mode with sample data. Sign in as a platform admin to manage real accounts.
          </p>
        )}
        {error && (
          <p className="admin-banner admin-banner--error" role="alert">
            {error}
            <button type="button" onClick={() => setError("")} aria-label="Dismiss">×</button>
          </p>
        )}
        {notice && (
          <p className="admin-banner admin-banner--success" role="status">
            {notice}
            <button type="button" onClick={() => setNotice("")} aria-label="Dismiss">×</button>
          </p>
        )}

        {/* HERO BANNER WITH SCOUTY */}
        <div className="admin-hero-banner">
          <div className="hero-content">
            <h2>Platform Administration</h2>
            <p className="hero-subtitle">Ecosystem Governance & Multi-Tenant Oversight</p>
            <p className="hero-desc">
              Moderate users, approve institutions and companies, review enterprise challenges, and configure platform master data.
            </p>
            <div className="hero-actions">
              <button type="button" className="btn-hero primary" onClick={() => { setOrgStatusFilter("pending"); setActiveTab("orgs"); }}>
                Review Pending Sign-ups ({pendingOrgCount})
              </button>
              <button type="button" className="btn-hero secondary" onClick={() => setActiveTab("audit")}>
                View Audit Trail
              </button>
            </div>
          </div>

          <div className="scouty-mascot-wrapper">
            <img src={scoutyImg} alt="Scouty the Explorer" className="scouty-mascot-img" />
          </div>
        </div>

        {/* STATS OVERVIEW CARDS */}
        {stats && (
          <div className="stat-cards-grid">
            <div className="stat-card blue">
              <div className="stat-header">
                <span className="stat-label">Total Users</span>
                <span className="stat-icon-pill">👥</span>
              </div>
              <div className="stat-value">{stats.total_users}</div>
              <div className="stat-sub">{stats.active_users} active accounts</div>
            </div>

            <div className="stat-card amber">
              <div className="stat-header">
                <span className="stat-label">Organizations</span>
                <span className="stat-icon-pill">🏢</span>
              </div>
              <div className="stat-value">{stats.total_organizations}</div>
              <div className="stat-sub">
                {stats.approved_organizations} approved · {stats.pending_organizations} pending
              </div>
            </div>

            <div className="stat-card green">
              <div className="stat-header">
                <span className="stat-label">Challenges</span>
                <span className="stat-icon-pill">🎯</span>
              </div>
              <div className="stat-value">{stats.total_challenges}</div>
              <div className="stat-sub">in the catalog</div>
            </div>

            <div className="stat-card purple">
              <div className="stat-header">
                <span className="stat-label">Governance & Audit</span>
                <span className="stat-icon-pill">🛡️</span>
              </div>
              <div className="stat-value">Active</div>
              <div className="stat-sub">RBAC & Audit logging enabled</div>
            </div>
          </div>
        )}

        {/* TAB 1: DASHBOARD OVERVIEW */}
        {activeTab === "dashboard" && (
          <div className="dashboard-sections-grid">
            <div className="dashboard-panel-card">
              <div className="panel-header-row">
                <div>
                  <h3>Pending Organization Sign-ups</h3>
                  <p className="panel-subtitle">Institutions and companies waiting for approval before they can sign in</p>
                </div>
                <button type="button" className="btn-action" onClick={() => { setOrgStatusFilter("pending"); setActiveTab("orgs"); }}>
                  Open Organizations →
                </button>
              </div>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Organization</th>
                    <th>Type</th>
                    <th>Contact</th>
                    <th>Signed up</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingOrgs.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="admin-empty-cell">No sign-ups waiting for approval.</td>
                    </tr>
                  ) : (
                    pendingOrgs.map((org) => (
                      <tr key={org.id}>
                        <td><strong>{org.name}</strong></td>
                        <td>{typeLabel(org.type)}</td>
                        <td>{contactOf(org)}</td>
                        <td>{formatDate(org.created_at)}</td>
                        <td>{orgActions(org)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="dashboard-panel-card">
              <div className="panel-header-row">
                <div>
                  <h3>Pending Challenge Approvals</h3>
                  <p className="panel-subtitle">Company-sponsored challenges waiting for publication (preview)</p>
                </div>
                <button type="button" className="btn-action" onClick={() => setActiveTab("challenges")}>
                  Open Approval Queue →
                </button>
              </div>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Challenge Title</th>
                    <th>Company</th>
                    <th>Category</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {challenges.map((c) => (
                    <tr key={c.id}>
                      <td><strong>{c.title}</strong></td>
                      <td>{c.company}</td>
                      <td>{c.category}</td>
                      <td>
                        <span className={`status-pill ${c.status === "approved" ? "active" : c.status === "rejected" ? "inactive" : "pending"}`}>
                          {c.status.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: USERS DIRECTORY */}
        {activeTab === "users" && (
          <div className="dashboard-panel-card">
            <div className="panel-header-row">
              <h3>User Management</h3>
              <div className="admin-filters">
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                  <option value="">All Roles</option>
                  {ROLE_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
            </div>

            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="admin-empty-cell">
                      {isPreview ? "Sign in as an admin to load live users." : "No users matched your filter."}
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.email || "—"}</td>
                      <td>
                        <select
                          className="role-select"
                          value={u.role}
                          disabled={workingId === u.id || u.id === user?.id}
                          title={u.id === user?.id ? "You can't change your own role" : undefined}
                          onChange={(e) => handleRoleChange(u, e.target.value)}
                        >
                          {ROLE_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                        </select>
                      </td>
                      <td>
                        <span className={u.is_active !== false ? "status-pill active" : "status-pill inactive"}>
                          {u.is_active !== false ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-action"
                          disabled={workingId === u.id || u.id === user?.id}
                          title={u.id === user?.id ? "You can't deactivate your own account" : undefined}
                          onClick={() => handleToggleStatus(u)}
                        >
                          {u.is_active !== false ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: ORGANIZATIONS APPROVAL */}
        {activeTab === "orgs" && (
          <div className="dashboard-panel-card">
            <div className="panel-header-row">
              <div>
                <h3>Organizations & Institutions</h3>
                <p className="panel-subtitle">Approve schools, colleges, incubators and companies. Only approved organizations can sign in.</p>
              </div>
              <div className="admin-filters">
                <select value={orgStatusFilter} onChange={(e) => setOrgStatusFilter(e.target.value)}>
                  {ORG_STATUS_FILTERS.map((f) => <option key={f.value || "all"} value={f.value}>{f.label}</option>)}
                </select>
                <select value={orgTypeFilter} onChange={(e) => setOrgTypeFilter(e.target.value)}>
                  <option value="all">All Types</option>
                  <option value="institute">Institutions</option>
                  <option value="company">Companies</option>
                </select>
              </div>
            </div>

            <table className="admin-table">
              <thead>
                <tr>
                  <th>Organization Name</th>
                  <th>Type</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleOrgs.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="admin-empty-cell">No organizations match this filter.</td>
                  </tr>
                ) : (
                  visibleOrgs.map((org) => (
                    <tr key={org.id}>
                      <td>
                        <strong>{org.name}</strong>
                        <div className="admin-cell-sub">
                          Signed up {formatDate(org.created_at)}
                          {org.website && (
                            <>
                              {" · "}
                              <a href={org.website} target="_blank" rel="noreferrer noopener">{org.website}</a>
                            </>
                          )}
                        </div>
                        {org.status_reason && <div className="admin-cell-sub">Reason: {org.status_reason}</div>}
                      </td>
                      <td>{typeLabel(org.type)}</td>
                      <td>{contactOf(org)}</td>
                      <td>
                        <span className={`status-pill ${STATUS_PILL[org.status] || "pending"}`}>
                          {org.status.charAt(0).toUpperCase() + org.status.slice(1)}
                        </span>
                      </td>
                      <td>{orgActions(org)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 4: CHALLENGE APPROVALS (preview) */}
        {activeTab === "challenges" && (
          <div className="dashboard-panel-card">
            <h3>Challenge Moderation & Approvals</h3>
            <p className="panel-subtitle">Review enterprise challenges before publishing to the student catalog</p>
            <p className="admin-banner" role="note">
              Preview: challenges don't have an approval status in the database yet, so this queue uses sample data
              and decisions don't hide or publish anything.
            </p>

            <div className="challenge-approval-list">
              {challenges.map((ch) => (
                <div key={ch.id} className="approval-item-card">
                  <div className="approval-item-header">
                    <div>
                      <h4>{ch.title}</h4>
                      <span className="approval-meta">
                        By <strong>{ch.company}</strong> · {ch.category} · {ch.difficulty}
                      </span>
                    </div>
                    <span className={`status-pill ${ch.status === "approved" ? "active" : ch.status === "rejected" ? "inactive" : "pending"}`}>
                      {ch.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="approval-summary">{ch.summary}</p>
                  <div className="approval-controls">
                    <input
                      type="text"
                      placeholder="Optional feedback note to company..."
                      value={feedbackMap[ch.id] || ""}
                      onChange={(e) => setFeedbackMap({ ...feedbackMap, [ch.id]: e.target.value })}
                    />
                    <button type="button" className="btn-approve" onClick={() => handleChallengeDecision(ch.id, "approved")}>
                      Approve & Publish
                    </button>
                    <button type="button" className="btn-reject" onClick={() => handleChallengeDecision(ch.id, "rejected")}>
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: AUDIT LOGS */}
        {activeTab === "audit" && (
          <div className="dashboard-panel-card">
            <h3>System Audit Trail</h3>
            <p className="panel-subtitle">Immutable log of administrative actions across the platform</p>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Target Type</th>
                  <th>Details</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="admin-empty-cell">
                      {isPreview
                        ? "Sign in as an admin to load the audit trail."
                        : "No audit events recorded yet. Approve an organization or update a user to log an entry."}
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td><span className="action-tag">{log.action}</span></td>
                      <td>{log.target_type || "N/A"}</td>
                      <td>{formatDetails(log.details)}</td>
                      <td>{new Date(log.created_at).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 6: MASTER DATA CONFIGURATION (BRD 13.2) */}
        {activeTab === "settings" && (
          <div className="dashboard-panel-card">
            <h3>Master Data & Gamification Rules</h3>
            <p className="panel-subtitle">Configure global challenge themes, categories, and XP multipliers (not saved yet)</p>

            <div className="master-data-grid">
              <div className="master-box">
                <h4>Challenge Categories & Themes</h4>
                <div className="tag-cloud">
                  {categories.map((cat) => (
                    <span key={cat} className="master-tag">
                      {cat}
                      <button type="button" onClick={() => setCategories(categories.filter((c) => c !== cat))}>
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <form onSubmit={handleAddCategory} className="inline-add-form">
                  <input
                    type="text"
                    placeholder="Add new theme or category..."
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                  />
                  <button type="submit" className="btn-action">Add</button>
                </form>
              </div>

              <div className="master-box">
                <h4>Global XP & Reward Multiplier</h4>
                <p className="panel-subtitle">Adjust platform-wide XP gain during hackathons or events</p>
                <div className="inline-add-form">
                  <select value={xpMultiplier} onChange={(e) => setXpMultiplier(Number(e.target.value))}>
                    <option value={1.0}>1.0x (Standard)</option>
                    <option value={1.5}>1.5x (Weekend Sprint)</option>
                    <option value={2.0}>2.0x (Hackathon Event)</option>
                  </select>
                  <button
                    type="button"
                    className="btn-approve"
                    onClick={() => setNotice(`Global XP multiplier set to ${xpMultiplier}x (preview only, not saved).`)}
                  >
                    Save Rule
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
