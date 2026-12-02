import React, { useEffect, useState } from "react";
import "./StudentPanel.css";
import StickerArt from "./StickerArt";
import studentMascotImage from "./institute-students.webp";

const FOUR_PHASES = [
  {
    phase: 1,
    key: "Canvas",
    title: "Phase 1: Problem Canvas",
    prompt: "Define the core problem, target users, root causes, and success criteria."
  },
  {
    phase: 2,
    key: "Ideate",
    title: "Phase 2: Ideate",
    prompt: "Brainstorm solution angles, workflows, and MVP features."
  },
  {
    phase: 3,
    key: "Evaluation",
    title: "Phase 3: Evaluation",
    prompt: "Validate feasibility, edge cases, risks, and rubric alignment."
  },
  {
    phase: 4,
    key: "Submission",
    title: "Phase 4: Submit Project",
    prompt: "Package your demo link, summary notes, and final pitch for review."
  }
];

export default function StudentProjects({
  projects = [],
  activeWorkspaceProjectId = null,
  onClearActiveWorkspaceProject,
  onUpdateProjectPhase,
  onSavePhaseNote
}) {
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState(activeWorkspaceProjectId);

  useEffect(() => {
    if (activeWorkspaceProjectId) {
      setSelectedProjectId(activeWorkspaceProjectId);
    }
  }, [activeWorkspaceProjectId]);

  const selectedProject =
    projects.find((p) => String(p.id) === String(selectedProjectId)) || null;

  const getPhaseLabel = (idx) => {
    const safeIdx = Math.max(0, Math.min(idx ?? 0, FOUR_PHASES.length - 1));
    const step = FOUR_PHASES[safeIdx];
    return `Phase ${step.phase}: ${step.key}`;
  };

  const countAll = projects.length;
  const countActive = projects.filter((p) => p.status === "active").length;
  const countDueSoon = projects.filter((p) => p.status === "active").length;
  const countShortlisted = projects.filter((p) => p.status === "shortlisted").length;

  const filtered = projects.filter((p) => {
    const q = searchTerm.toLowerCase();
    const stageLabel = getPhaseLabel(p.currentPhaseIndex);
    const matchSearch =
      p.challengeTitle.toLowerCase().includes(q) ||
      p.sponsor.toLowerCase().includes(q) ||
      stageLabel.toLowerCase().includes(q) ||
      (p.domain || "").toLowerCase().includes(q);

    let matchStatus = true;
    if (filterStatus === "active") matchStatus = p.status === "active";
    if (filterStatus === "shortlisted") matchStatus = p.status === "shortlisted";
    return matchSearch && matchStatus;
  });

  const handleCloseWorkspace = () => {
    setSelectedProjectId(null);
    onClearActiveWorkspaceProject?.();
  };

  return (
    <>
      {/* 1. HERO BANNER WITH STICKER */}
      <section
        className="header-banner purple-banner"
        style={{
          background: "linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)",
          position: "relative",
          overflow: "visible",
          padding: "24px 320px 24px 32px",
          minHeight: "180px",
          borderRadius: "18px",
          boxSizing: "border-box",
          color: "white"
        }}
      >
        <div className="banner-left" style={{ zIndex: 2 }}>
          <div className="banner-subtitle" style={{ fontSize: "11px", fontWeight: "700", opacity: 0.85, marginBottom: "4px", letterSpacing: "0.5px" }}>
            WORKSPACE • ACTIVE PROJECTS & CHALLENGES
          </div>
          <h1 className="banner-title" style={{ margin: "0 0 6px 0", fontSize: "26px", fontWeight: 800, color: "#ffffff" }}>
            My Projects
          </h1>
          <div className="banner-subtitle" style={{ fontSize: "13.5px", color: "#ede9fe", fontWeight: 600, marginBottom: "6px" }}>
            {countActive} active workspaces • Canvas → Ideate → Evaluation → Submit Project
          </div>
          <p className="banner-desc" style={{ margin: 0, fontSize: "13px", color: "#ede9fe", opacity: 0.9, lineHeight: "1.4", maxWidth: "600px" }}>
            Track your institutional assignments, corporate challenges, and self-driven startup ideas across all four progression phases.
          </p>
        </div>

        <StickerArt
          src={studentMascotImage}
          baseRotate={2}
          style={{ position: "absolute", right: "36px", bottom: "-12px", width: "180px", zIndex: 1 }}
        />
      </section>

      {/* 4-PHASE WORKSPACE PANEL WHEN OPEN */}
      {selectedProject && (
        <section
          className="dashboard-panel"
          style={{
            marginTop: "24px",
            border: "2px solid #7c3aed",
            borderRadius: "16px",
            padding: "24px"
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px", marginBottom: "20px", flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#7c3aed", textTransform: "uppercase" }}>
                4-Phase Workspace • {selectedProject.sponsor}
              </div>
              <h2 style={{ margin: "4px 0", fontSize: "20px", fontWeight: 800, color: "#0f172a" }}>
                {selectedProject.challengeTitle}
              </h2>
              <div style={{ fontSize: "12.5px", color: "#64748b" }}>
                Domain: <strong>{selectedProject.domain || "General"}</strong> • Difficulty:{" "}
                <strong>{selectedProject.difficulty || "Beginner"}</strong> • XP: <strong>+{selectedProject.xpEarned}</strong>
              </div>
            </div>

            <button
              onClick={handleCloseWorkspace}
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#fff",
                color: "#334155",
                fontWeight: 700,
                fontSize: "12.5px",
                cursor: "pointer"
              }}
            >
              ← Back to All Projects
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "10px", marginBottom: "20px" }}>
            {FOUR_PHASES.map((step, idx) => {
              const isCurrent = idx === (selectedProject.currentPhaseIndex ?? 0);
              const isDone = idx < (selectedProject.currentPhaseIndex ?? 0);
              return (
                <button
                  key={step.key}
                  onClick={() => onUpdateProjectPhase?.(selectedProject.id, idx)}
                  style={{
                    padding: "12px",
                    borderRadius: "12px",
                    border: isCurrent ? "2px solid #7c3aed" : "1px solid #e2e8f0",
                    background: isCurrent ? "#f3e8ff" : isDone ? "#f0fdf4" : "#f8fafc",
                    textAlign: "left",
                    cursor: "pointer"
                  }}
                >
                  <div style={{ fontSize: "11px", fontWeight: 800, color: isCurrent ? "#6b21a8" : isDone ? "#15803d" : "#64748b" }}>
                    {isDone ? "✓ Completed" : isCurrent ? "• Active Phase" : `Phase ${step.phase}`}
                  </div>
                  <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a", marginTop: "2px" }}>
                    {step.key}
                  </div>
                </button>
              );
            })}
          </div>

          {(() => {
            const idx = selectedProject.currentPhaseIndex ?? 0;
            const currentStep = FOUR_PHASES[idx] || FOUR_PHASES[0];
            const noteValue = selectedProject.phaseNotes?.[currentStep.key] || "";

            return (
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "18px" }}>
                <h3 style={{ margin: "0 0 6px 0", fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
                  {currentStep.title}
                </h3>
                <p style={{ margin: "0 0 12px 0", fontSize: "13px", color: "#475569" }}>
                  {currentStep.prompt}
                </p>
                <textarea
                  rows="3"
                  placeholder={`Write your ${currentStep.key} notes or deliverables...`}
                  value={noteValue}
                  onChange={(e) => onSavePhaseNote?.(selectedProject.id, currentStep.key, e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                    background: "#fff"
                  }}
                />

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "14px", gap: "10px", flexWrap: "wrap" }}>
                  <button
                    disabled={idx === 0}
                    onClick={() => onUpdateProjectPhase?.(selectedProject.id, idx - 1)}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#fff",
                      color: "#334155",
                      fontWeight: 700,
                      fontSize: "12.5px",
                      cursor: idx === 0 ? "not-allowed" : "pointer",
                      opacity: idx === 0 ? 0.5 : 1
                    }}
                  >
                    ← Previous Phase
                  </button>

                  {idx < FOUR_PHASES.length - 1 ? (
                    <button
                      onClick={() => onUpdateProjectPhase?.(selectedProject.id, idx + 1)}
                      style={{
                        padding: "9px 18px",
                        borderRadius: "8px",
                        border: "none",
                        background: "#7c3aed",
                        color: "#fff",
                        fontWeight: 700,
                        fontSize: "13px",
                        cursor: "pointer"
                      }}
                    >
                      Advance to {FOUR_PHASES[idx + 1].key} →
                    </button>
                  ) : (
                    <button
                      onClick={() => onUpdateProjectPhase?.(selectedProject.id, idx, "submitted")}
                      style={{
                        padding: "9px 18px",
                        borderRadius: "8px",
                        border: "none",
                        background: "#16a34a",
                        color: "#fff",
                        fontWeight: 700,
                        fontSize: "13px",
                        cursor: "pointer"
                      }}
                    >
                      ✓ Submit Project
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </section>
      )}

      {/* 2. STAT CARDS */}
      <section className="stats-grid" style={{ marginTop: "24px" }}>
        <div className={`stat-card ${filterStatus === "all" ? "active" : ""}`} onClick={() => setFilterStatus("all")} style={{ cursor: "pointer" }}>
          <div className="stat-card-top">
            <span className="stat-label">Total Projects</span>
            <div className="stat-tile blue">🚀</div>
          </div>
          <div className="stat-value">{countAll}</div>
          <div className="stat-footnote">All tracks</div>
        </div>

        <div className={`stat-card ${filterStatus === "active" ? "active" : ""}`} onClick={() => setFilterStatus("active")} style={{ cursor: "pointer" }}>
          <div className="stat-card-top">
            <span className="stat-label">Active</span>
            <div className="stat-tile yellow">⚡</div>
          </div>
          <div className="stat-value">{countActive}</div>
          <div className="stat-footnote">In progress sprints</div>
        </div>

        <div className={`stat-card ${filterStatus === "due" ? "active" : ""}`} onClick={() => setFilterStatus("due")} style={{ cursor: "pointer" }}>
          <div className="stat-card-top">
            <span className="stat-label">Due Soon</span>
            <div className="stat-tile green">⏳</div>
          </div>
          <div className="stat-value">{countDueSoon}</div>
          <div className="stat-footnote">Active deadlines</div>
        </div>

        <div className={`stat-card ${filterStatus === "shortlisted" ? "active" : ""}`} onClick={() => setFilterStatus("shortlisted")} style={{ cursor: "pointer" }}>
          <div className="stat-card-top">
            <span className="stat-label">Shortlisted</span>
            <div className="stat-tile star">★</div>
          </div>
          <div className="stat-value">{countShortlisted}</div>
          <div className="stat-footnote">Top AI reviews</div>
        </div>
      </section>

      {/* 3. TABLE PANEL CARD */}
      <section className="dashboard-panel" style={{ marginTop: "24px" }}>
        <div className="panel-header-row" style={{ marginBottom: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="search-input-wrapper" style={{ flex: 1, maxWidth: "400px" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              className="search-input-clean"
              placeholder="Search projects by title or sponsor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <span className="count-badge" style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-secondary)" }}>
            {filtered.length} projects found
          </span>
        </div>

        <table className="perf-table-clean">
          <thead>
            <tr>
              <th>Challenge Sprint</th>
              <th>Sponsor / Track</th>
              <th>Current Stage</th>
              <th>Milestone Progress</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const phaseIdx = p.currentPhaseIndex ?? 0;
              const pct = Math.round(((phaseIdx + 1) / FOUR_PHASES.length) * 100);
              return (
                <tr key={p.id}>
                  <td>
                    <div className="dept-name-cell" style={{ fontWeight: 800, color: "var(--theme-navy)" }}>
                      {p.challengeTitle}
                    </div>
                    <div style={{ fontSize: "11.5px", color: "var(--text-secondary)", marginTop: "2px" }}>
                      {p.domain ? `${p.domain} • ` : ""}XP: +{p.xpEarned} • AI Score: {p.aiScore}/100
                    </div>
                  </td>
                  <td>
                    <span className="tag-badge" style={{ background: "#f3e8ff", color: "#7c3aed" }}>
                      {p.sponsor}
                    </span>
                  </td>
                  <td style={{ fontWeight: 600, color: "var(--text-secondary)", fontSize: "13px" }}>
                    {getPhaseLabel(phaseIdx)}
                  </td>
                  <td>
                    <div className="dist-bar-track" style={{ width: "120px" }}>
                      <div
                        className="dist-bar-fill"
                        style={{ width: `${pct}%`, background: "#7c3aed" }}
                      />
                    </div>
                  </td>
                  <td style={{ fontWeight: 700, color: "var(--theme-navy)" }}>
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: "700",
                        color: p.status === "shortlisted" || p.status === "submitted" ? "#16a34a" : "#2563eb",
                        background: p.status === "shortlisted" || p.status === "submitted" ? "#f0fdf4" : "#eff6ff",
                        padding: "4px 10px",
                        borderRadius: "10px"
                      }}
                    >
                      ● {p.status}
                    </span>
                  </td>
                  <td>
                    <button
                      onClick={() => setSelectedProjectId(p.id)}
                      style={{
                        padding: "6px 14px",
                        fontSize: "12px",
                        background: "#7c3aed",
                        color: "#fff",
                        border: "none",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontWeight: 600
                      }}
                    >
                      Open Workspace →
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </>
  );
}