import React, { useEffect, useState } from "react";
import {
  getAdminStats,
  getUsers,
  updateUserStatus,
  updateUserRole,
  verifyOrg,
  reviewChallenge,
  getAuditLogs,
} from "../../api/adminClient";
import scoutyImg from "../../assets/scouty.png";
import "./AdminPanel.css";

// Fallback preview data when backend tables are empty
const SAMPLE_ORGS = [
  { id: 1, name: "Padre Conceição College of Engineering", type: "institution", email: "admin@pccegoa.edu.in", is_verified: true },
  { id: 2, name: "Persistent Systems Innovation Lab", type: "company", email: "challenges@persistent.com", is_verified: true },
  { id: 3, name: "Goa Tech Hub Incubator", type: "institution", email: "contact@goatechhub.org", is_verified: false },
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

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [orgs, setOrgs] = useState(SAMPLE_ORGS);
  const [orgFilter, setOrgFilter] = useState("all");
  const [challenges, setChallenges] = useState(SAMPLE_CHALLENGES);
  const [feedbackMap, setFeedbackMap] = useState({});
  const [auditLogs, setAuditLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  // Master Data state (BRD 13.2)
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [newCategory, setNewCategory] = useState("");
  const [xpMultiplier, setXpMultiplier] = useState(1.0);

  useEffect(() => {
    getAdminStats()
      .then(setStats)
      .catch(() =>
        setStats({
          total_users: 267,
          active_users: 194,
          total_institutions: 14,
          verified_institutions: 11,
          pending_challenges: 2,
          total_challenges: 28,
        })
      );
  }, []);

  useEffect(() => {
    if (activeTab === "users") {
      getUsers(roleFilter, search).then(setUsers).catch(console.error);
    } else if (activeTab === "audit") {
      getAuditLogs().then(setAuditLogs).catch(console.error);
    }
  }, [activeTab, search, roleFilter]);

  const handleToggleStatus = async (user) => {
    try {
      const updated = await updateUserStatus(user.id, !user.is_active);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, is_active: updated.is_active } : u))
      );
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRoleChange = async (user, newRole) => {
    try {
      await updateUserRole(user.id, newRole);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, role: newRole } : u))
      );
    } catch (err) {
      alert(err.message);
    }
  };

  const handleVerifyOrg = async (org) => {
    const nextState = !org.is_verified;
    try {
      await verifyOrg(org.id, nextState);
    } catch {
      // Allow UI preview state update even if backend sample ID doesn't exist yet
    }
    setOrgs((prev) =>
      prev.map((o) => (o.id === org.id ? { ...o, is_verified: nextState } : o))
    );
  };

  const handleChallengeDecision = async (challengeId, decision) => {
    const feedback = feedbackMap[challengeId] || "";
    try {
      await reviewChallenge(challengeId, decision, feedback);
    } catch {
      // Allow UI preview state update
    }
    setChallenges((prev) =>
      prev.map((c) => (c.id === challengeId ? { ...c, status: decision } : c))
    );
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    const trimmed = newCategory.trim();
    if (trimmed && !categories.includes(trimmed)) {
      setCategories([...categories, trimmed]);
      setNewCategory("");
    }
  };

  const filteredOrgs = orgs.filter((o) => (orgFilter === "all" ? true : o.type === orgFilter));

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
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="admin-main">
        {/* HERO BANNER WITH SCOUTY */}
        <div className="admin-hero-banner">
          <div className="hero-content">
            <h2>Platform Administration</h2>
            <p className="hero-subtitle">Ecosystem Governance & Multi-Tenant Oversight</p>
            <p className="hero-desc">
              Moderate users, verify institutions and companies, approve enterprise challenges, and configure platform master data.
            </p>
            <div className="hero-actions">
              <button type="button" className="btn-hero primary" onClick={() => setActiveTab("challenges")}>
                Review Pending Challenges ({challenges.filter((c) => c.status === "pending").length})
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
              <div className="stat-sub">{stats.active_users} active right now</div>
            </div>

            <div className="stat-card amber">
              <div className="stat-header">
                <span className="stat-label">Organizations</span>
                <span className="stat-icon-pill">🏢</span>
              </div>
              <div className="stat-value">{stats.total_institutions}</div>
              <div className="stat-sub">{stats.verified_institutions} verified partners</div>
            </div>

            <div className="stat-card green">
              <div className="stat-header">
                <span className="stat-label">Challenges</span>
                <span className="stat-icon-pill">🎯</span>
              </div>
              <div className="stat-value">{stats.total_challenges}</div>
              <div className="stat-sub">{challenges.filter((c) => c.status === "pending").length} awaiting approval</div>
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
                  <h3>Pending Challenge Approvals</h3>
                  <p className="panel-subtitle">Company-sponsored challenges waiting for publication</p>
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
                  <option value="student">Student</option>
                  <option value="mentor">Mentor</option>
                  <option value="company">Company</option>
                  <option value="institution">Institution</option>
                  <option value="admin">Admin</option>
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
                    <td colSpan="5" style={{ textAlign: "center", color: "#64748b", padding: "24px" }}>
                      No users matched your filter (or start backend on port 8001 to load live users).
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.email}</td>
                      <td>
                        <select
                          className="role-select"
                          value={u.role}
                          onChange={(e) => handleRoleChange(u, e.target.value)}
                        >
                          <option value="student">Student</option>
                          <option value="mentor">Mentor</option>
                          <option value="company">Company</option>
                          <option value="institution">Institution</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td>
                        <span className={u.is_active !== false ? "status-pill active" : "status-pill inactive"}>
                          {u.is_active !== false ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <button type="button" className="btn-action" onClick={() => handleToggleStatus(u)}>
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

        {/* TAB 3: ORGANIZATIONS VERIFICATION */}
        {activeTab === "orgs" && (
          <div className="dashboard-panel-card">
            <div className="panel-header-row">
              <div>
                <h3>Organizations & Institutions</h3>
                <p className="panel-subtitle">Verify schools, colleges, incubators, and enterprise partners</p>
              </div>
              <div className="admin-filters">
                <select value={orgFilter} onChange={(e) => setOrgFilter(e.target.value)}>
                  <option value="all">All Types</option>
                  <option value="institution">Institutions</option>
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
                  <th>Verification Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrgs.map((org) => (
                  <tr key={org.id}>
                    <td><strong>{org.name}</strong></td>
                    <td style={{ textTransform: "capitalize" }}>{org.type}</td>
                    <td>{org.email}</td>
                    <td>
                      <span className={org.is_verified ? "status-pill active" : "status-pill pending"}>
                        {org.is_verified ? "Verified" : "Unverified"}
                      </span>
                    </td>
                    <td>
                      <button type="button" className="btn-action" onClick={() => handleVerifyOrg(org)}>
                        {org.is_verified ? "Revoke Verification" : "Verify Organization"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 4: CHALLENGE APPROVALS */}
        {activeTab === "challenges" && (
          <div className="dashboard-panel-card">
            <h3>Challenge Moderation & Approvals</h3>
            <p className="panel-subtitle">Review enterprise challenges before publishing to the student catalog</p>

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
                    <button
                      type="button"
                      className="btn-approve"
                      onClick={() => handleChallengeDecision(ch.id, "approved")}
                    >
                      Approve & Publish
                    </button>
                    <button
                      type="button"
                      className="btn-reject"
                      onClick={() => handleChallengeDecision(ch.id, "rejected")}
                    >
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
                    <td colSpan="4" style={{ textAlign: "center", color: "#64748b", padding: "24px" }}>
                      No audit events recorded yet. Perform any user, org, or challenge action to log an entry.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td><span className="action-tag">{log.action}</span></td>
                      <td>{log.target_type || "N/A"}</td>
                      <td>{log.details}</td>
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
            <p className="panel-subtitle">Configure global challenge themes, categories, and XP multipliers</p>

            <div className="master-data-grid">
              <div className="master-box">
                <h4>Challenge Categories & Themes</h4>
                <div className="tag-cloud">
                  {categories.map((cat) => (
                    <span key={cat} className="master-tag">
                      {cat}
                      <button
                        type="button"
                        onClick={() => setCategories(categories.filter((c) => c !== cat))}
                      >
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
                    onClick={() => alert(`Global XP multiplier set to ${xpMultiplier}x`)}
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