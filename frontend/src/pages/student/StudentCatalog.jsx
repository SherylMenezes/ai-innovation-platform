import React, { useMemo, useState } from "react";
import "./StudentPanel.css";

import StickerArt from "./StickerArt";
import challengeMascotImage from "./institute-challenges.webp";

export default function StudentCatalog({
  catalogItems = [],
  enrolledProjects = [],
  onEnrollChallenge,
  onCreateStartupIdea,
  onOpenWorkspaceProject
}) {
  const [filterType, setFilterType] = useState("all");
  const [filterDomain, setFilterDomain] = useState("all");
  const [filterDifficulty, setFilterDifficulty] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    domain: "AI & EdTech",
    difficulty: "Beginner",
    targetAudience: "Students & Campus Staff",
    techStack: "React, FastAPI, Supabase",
    timelineWeeks: "4"
  });

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  const domains = useMemo(() => {
    const set = new Set(catalogItems.map((i) => i.domain).filter(Boolean));
    return ["all", ...Array.from(set)];
  }, [catalogItems]);

  const phaseLabels = [
    "Phase 1: Canvas",
    "Phase 2: Ideate",
    "Phase 3: Evaluation",
    "Phase 4: Submit Project"
  ];

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      triggerToast("⚠️ Please enter a title for your startup idea.");
      return;
    }

    const newItem = {
      id: `st-${Date.now()}`,
      title: formData.title.trim(),
      type: "Startup Idea",
      source: "startup",
      domain: formData.domain || "AI & EdTech",
      difficulty: formData.difficulty || "Beginner",
      xp: "+450 XP",
      xpValue: 450,
      dueDate: "2026-12-28",
      desc:
        formData.description.trim() ||
        `Self-driven startup concept (${formData.techStack || "MVP"}) over ${formData.timelineWeeks || 4} weeks.`,
      sponsor: `Self-Driven • ${formData.targetAudience || "Open Level"}`
    };

    onCreateStartupIdea?.(newItem);
    setIsModalOpen(false);
    triggerToast("🚀 Your startup idea workspace was created and enrolled!");

    setFormData({
      title: "",
      description: "",
      domain: "AI & EdTech",
      difficulty: "Beginner",
      targetAudience: "Students & Campus Staff",
      techStack: "React, FastAPI, Supabase",
      timelineWeeks: "4"
    });
  };

  const handleAccept = (item) => {
    const project = onEnrollChallenge?.(item);
    triggerToast(`✅ "${item.title}" opened in your 4-phase workspace!`);
    if (project && onOpenWorkspaceProject) {
      onOpenWorkspaceProject(project.id);
    }
  };

  const filtered = catalogItems.filter((item) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      item.title.toLowerCase().includes(q) ||
      item.desc.toLowerCase().includes(q) ||
      item.sponsor.toLowerCase().includes(q) ||
      (item.domain || "").toLowerCase().includes(q);

    const matchesType =
      filterType === "all" ||
      (filterType === "institution" && item.type === "Institution") ||
      (filterType === "company" && item.type === "Company Track") ||
      (filterType === "startup" && item.type === "Startup Idea");

    const matchesDomain =
      filterDomain === "all" || (item.domain || "") === filterDomain;

    const matchesDifficulty =
      filterDifficulty === "all" ||
      (item.difficulty || "").toLowerCase() === filterDifficulty.toLowerCase();

    return matchesSearch && matchesType && matchesDomain && matchesDifficulty;
  });

  const companyCount = catalogItems.filter((i) => i.type === "Company Track").length;
  const institutionCount = catalogItems.filter((i) => i.type === "Institution").length;
  const startupCount = catalogItems.filter((i) => i.type === "Startup Idea").length;

  return (
    <div className="inst-content-container">
      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div
          style={{
            position: "fixed",
            bottom: "24px",
            right: "24px",
            background: "#0f172a",
            color: "#fff",
            padding: "12px 20px",
            borderRadius: "12px",
            zIndex: 3000,
            boxShadow: "0 10px 15px -3px rgba(0,0,0,0.2)",
            fontWeight: 600,
            fontSize: "13.5px",
            borderLeft: "4px solid #7c3aed"
          }}
        >
          {toastMessage}
        </div>
      )}

      {/* STUDENT STARTUP IDEA CREATION MODAL */}
      {isModalOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(15, 23, 42, 0.5)",
            backdropFilter: "blur(4px)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 2000,
            padding: "20px"
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "20px",
              width: "100%",
              maxWidth: "580px",
              padding: "32px",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
              border: "1px solid #e2e8f0",
              boxSizing: "border-box",
              maxHeight: "90vh",
              overflowY: "auto"
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: "20px"
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: "#0f172a" }}>
                  Create Your Startup Idea
                </h2>
                <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>
                  Launch a self-driven project workspace and start at Phase 1: Canvas.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: "22px",
                  cursor: "pointer",
                  color: "#94a3b8"
                }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleFormSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: 700, color: "#334155", marginBottom: "6px" }}>
                  Startup Project Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. AI Campus Energy Saver"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13.5px",
                    outline: "none",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "13px", fontWeight: 700, color: "#334155", marginBottom: "6px" }}>
                  Problem & Solution Overview
                </label>
                <textarea
                  rows="3"
                  placeholder="What problem are you solving and how does your solution work?"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13.5px",
                    outline: "none",
                    boxSizing: "border-box",
                    resize: "vertical"
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, color: "#334155", marginBottom: "6px" }}>
                    Domain
                  </label>
                  <select
                    value={formData.domain}
                    onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13.5px",
                      outline: "none",
                      background: "#fff",
                      boxSizing: "border-box"
                    }}
                  >
                    <option value="AI & EdTech">AI & EdTech</option>
                    <option value="Sustainability & IoT">Sustainability & IoT</option>
                    <option value="Full-Stack & Data">Full-Stack & Data</option>
                    <option value="Cybersecurity & FinTech">Cybersecurity & FinTech</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, color: "#334155", marginBottom: "6px" }}>
                    Difficulty Level
                  </label>
                  <select
                    value={formData.difficulty}
                    onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13.5px",
                      outline: "none",
                      background: "#fff",
                      boxSizing: "border-box"
                    }}
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, color: "#334155", marginBottom: "6px" }}>
                    Proposed Tech Stack
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. React, Python, FastAPI"
                    value={formData.techStack}
                    onChange={(e) => setFormData({ ...formData, techStack: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13.5px",
                      outline: "none",
                      boxSizing: "border-box"
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: 700, color: "#334155", marginBottom: "6px" }}>
                    Timeline (Weeks)
                  </label>
                  <input
                    type="number"
                    value={formData.timelineWeeks}
                    onChange={(e) => setFormData({ ...formData, timelineWeeks: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13.5px",
                      outline: "none",
                      boxSizing: "border-box"
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: "16px" }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: "10px 20px",
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "none",
                    borderRadius: "10px",
                    fontWeight: 700,
                    fontSize: "13.5px",
                    cursor: "pointer"
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "10px 22px",
                    background: "#7c3aed",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "10px",
                    fontWeight: 700,
                    fontSize: "13.5px",
                    cursor: "pointer",
                    boxShadow: "0 4px 12px rgba(124, 58, 237, 0.3)"
                  }}
                >
                  Launch Workspace ➔
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 1. HERO BANNER */}
      <section
        className="header-banner"
        style={{
          background: "linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)",
          marginBottom: "24px",
          position: "relative",
          overflow: "visible",
          minHeight: "180px",
          borderRadius: "18px",
          padding: "24px 280px 24px 32px",
          color: "white"
        }}
      >
        <div className="banner-left" style={{ zIndex: 2 }}>
          <div className="banner-subtitle" style={{ fontSize: "11px", fontWeight: "700", opacity: 0.8, marginBottom: "4px" }}>
            WORKSPACE • CHALLENGE CATALOG
          </div>
          <h1 className="banner-title" style={{ color: "#fff", fontSize: "24px", fontWeight: 700, margin: "0 0 6px 0" }}>
            Challenge Catalog
          </h1>
          <div className="banner-subtitle" style={{ color: "#ede9fe", fontSize: "13.5px", margin: "0 0 14px 0" }}>
            Explore company-posted challenges, institution assignments, or launch your own startup idea—filtered by domain and difficulty.
          </div>
          <div className="banner-controls" style={{ marginTop: "16px" }}>
            <button
              className="btn-banner-action"
              onClick={() => setIsModalOpen(true)}
              style={{
                background: "#ffffff",
                color: "#7c3aed",
                fontWeight: 700,
                padding: "8px 16px",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(0,0,0,0.1)"
              }}
            >
              + Create My Own Idea
            </button>
          </div>
        </div>

        <StickerArt
          src={challengeMascotImage}
          baseRotate={2}
          style={{
            position: "absolute",
            right: "36px",
            bottom: "-12px",
            width: "220px"
          }}
        />
      </section>

      {/* 2. SOURCE FILTER TABS */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "16px", flexWrap: "wrap" }}>
        {[
          { id: "all", label: `All Challenges (${catalogItems.length})` },
          { id: "company", label: `Company Requests (${companyCount})` },
          { id: "institution", label: `Institution (${institutionCount})` },
          { id: "startup", label: `Startup Idea (${startupCount})` }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterType(tab.id)}
            style={{
              padding: "8px 16px",
              borderRadius: "20px",
              border: "none",
              background: filterType === tab.id ? "#7c3aed" : "#ffffff",
              color: filterType === tab.id ? "#ffffff" : "#475569",
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)"
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3. SEARCH + DOMAIN + DIFFICULTY BAR */}
      <section className="dashboard-panel" style={{ padding: "16px", marginBottom: "24px" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(220px, 2fr) minmax(160px, 1fr) minmax(160px, 1fr)",
            gap: "12px",
            alignItems: "center"
          }}
        >
          <div className="search-input-wrapper" style={{ width: "100%", maxWidth: "100%" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              className="search-input-clean"
              placeholder="Search company requests, keywords, or sponsors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            value={filterDomain}
            onChange={(e) => setFilterDomain(e.target.value)}
            style={{
              padding: "10px 12px",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              background: "#f8fafc",
              color: "#334155",
              fontWeight: 600,
              fontSize: "13px"
            }}
          >
            {domains.map((dom) => (
              <option key={dom} value={dom}>
                {dom === "all" ? "All Domains" : dom}
              </option>
            ))}
          </select>

          <select
            value={filterDifficulty}
            onChange={(e) => setFilterDifficulty(e.target.value)}
            style={{
              padding: "10px 12px",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              background: "#f8fafc",
              color: "#334155",
              fontWeight: 600,
              fontSize: "13px"
            }}
          >
            <option value="all">All Difficulties</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
      </section>

      {/* 4. CATALOG CARDS GRID */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "20px" }}>
        {filtered.map((item) => {
          const existingProject = enrolledProjects.find(
            (p) => String(p.challengeId) === String(item.id)
          );
          const isCompany = item.type === "Company Track" || item.source === "company";

          return (
            <div
              key={item.id}
              className="inst-card"
              style={{
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                border: isCompany ? "1px solid #ddd6fe" : "1px solid #e2e8f0",
                borderRadius: "16px",
                background: "#ffffff"
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "8px",
                      background: isCompany ? "#ede9fe" : "#f3e8ff",
                      color: isCompany ? "#5b21b6" : "#7c3aed"
                    }}
                  >
                    {item.type}
                  </span>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#16a34a" }}>{item.xp}</span>
                </div>

                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "10px" }}>
                  {item.domain && (
                    <span style={{ fontSize: "11px", fontWeight: 600, color: "#475569", background: "#f1f5f9", padding: "2px 8px", borderRadius: "6px" }}>
                      {item.domain}
                    </span>
                  )}
                  {item.difficulty && (
                    <span style={{ fontSize: "11px", fontWeight: 600, color: "#0f172a", background: "#fef3c7", padding: "2px 8px", borderRadius: "6px" }}>
                      {item.difficulty}
                    </span>
                  )}
                </div>

                <h3 style={{ fontSize: "16px", fontWeight: "800", color: "#0f172a", margin: "0 0 8px 0" }}>{item.title}</h3>
                <p style={{ fontSize: "13px", color: "#64748b", lineHeight: "1.5", margin: "0 0 16px 0" }}>{item.desc}</p>
              </div>

              <div>
                <div style={{ fontSize: "11.5px", color: "#94a3b8", marginBottom: "16px", borderTop: "1px solid #f1f5f9", paddingTop: "12px" }}>
                  Sponsor: <span style={{ fontWeight: 600, color: "#475569" }}>{item.sponsor}</span>
                </div>
                <button
                  onClick={() => handleAccept(item)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    background: existingProject ? "#0f172a" : "#7c3aed",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: "700",
                    fontSize: "13px",
                    cursor: "pointer"
                  }}
                >
                  {existingProject
                    ? `Continue (${phaseLabels[existingProject.currentPhaseIndex ?? 0]}) →`
                    : "Enroll & Start Phase 1: Canvas →"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}