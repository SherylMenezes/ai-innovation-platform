import React, { useEffect, useState } from "react";
import "./StudentPanel.css";

export default function StudentProfile({
  profileData,
  onSaveProfile,
  onRedeemJoinCode
}) {
  const [profile, setProfile] = useState(() => ({
    name: profileData?.name || "Sandra",
    email: profileData?.email || "sandra.student@sunrise.edu",
    cohort: profileData?.cohort || "Grade 10 - Science & AI Cohort",
    institution: profileData?.institution || "Sunrise Public School",
    sponsorTrack: profileData?.sponsorTrack || "EcoTech Solutions Track",
    joinCode: profileData?.joinCode || "SUNRISE-2026",
    reminderDays: profileData?.reminderDays ?? 3,
    notifications: profileData?.notifications ?? true,
    aiHints: profileData?.aiHints ?? true,
    affiliations: profileData?.affiliations || [
      {
        id: "aff-1",
        name: "Sunrise Public School",
        roleLabel: "Verified Institution",
        badge: "Verified ✓",
        type: "institution"
      },
      {
        id: "aff-2",
        name: "EcoTech Solutions Track",
        roleLabel: "Corporate Track",
        badge: "Enrolled 🚀",
        type: "company"
      }
    ]
  }));

  useEffect(() => {
    if (profileData) {
      setProfile((prev) => ({
        ...prev,
        ...profileData,
        affiliations: profileData.affiliations || prev.affiliations
      }));
    }
  }, [profileData]);

  const [inputCode, setInputCode] = useState("");
  const [codeMessage, setCodeMessage] = useState({ text: "", type: "" });
  const [saved, setSaved] = useState(false);

  const handleVerifyCode = (e) => {
    e.preventDefault();
    const cleanCode = inputCode.trim().toUpperCase();

    if (!cleanCode) {
      setCodeMessage({ text: "⚠️ Please enter a valid access code.", type: "error" });
      return;
    }

    let nextState = { ...profile, joinCode: cleanCode };
    let updateSummary = "";

    if (cleanCode.includes("SUNRISE")) {
      const orgName = "Sunrise Public School";
      nextState.institution = orgName;
      nextState.affiliations = [
        {
          id: `aff-${Date.now()}`,
          name: orgName,
          roleLabel: "Verified Institution",
          badge: "Verified ✓",
          type: "institution"
        },
        ...(profile.affiliations || []).filter((a) => a.name !== orgName)
      ];
      updateSummary = `Joined institution "${orgName}" using code ${cleanCode}.`;
    } else if (cleanCode.includes("ECOTECH") || cleanCode.includes("CORP")) {
      const trackName = "EcoTech Solutions Corporate Track";
      nextState.sponsorTrack = trackName;
      nextState.affiliations = [
        {
          id: `aff-${Date.now()}`,
          name: trackName,
          roleLabel: "Corporate Track",
          badge: "Enrolled 🚀",
          type: "company"
        },
        ...(profile.affiliations || []).filter((a) => a.name !== trackName)
      ];
      updateSummary = `Connected to "${trackName}" using code ${cleanCode} — company challenges unlocked.`;
    } else if (cleanCode.includes("FINGUARD")) {
      const trackName = "FinGuard Labs Security Track";
      nextState.sponsorTrack = trackName;
      nextState.affiliations = [
        {
          id: `aff-${Date.now()}`,
          name: trackName,
          roleLabel: "Corporate Track",
          badge: "Enrolled 🚀",
          type: "company"
        },
        ...(profile.affiliations || []).filter((a) => a.name !== trackName)
      ];
      updateSummary = `Connected to "${trackName}" using code ${cleanCode} — cybersecurity challenge unlocked.`;
    } else if (cleanCode.includes("RETAIL")) {
      const trackName = "RetailPulse Commerce Track";
      nextState.sponsorTrack = trackName;
      nextState.affiliations = [
        {
          id: `aff-${Date.now()}`,
          name: trackName,
          roleLabel: "Corporate Track",
          badge: "Enrolled 🚀",
          type: "company"
        },
        ...(profile.affiliations || []).filter((a) => a.name !== trackName)
      ];
      updateSummary = `Connected to "${trackName}" using code ${cleanCode} — retail analytics challenge unlocked.`;
    } else {
      // Allow any custom mock institute/company code so testing feels flexible
      const isCompanyCode = cleanCode.includes("CO") || cleanCode.includes("TRK") || cleanCode.includes("LAB");
      const customName = isCompanyCode
        ? `${cleanCode} Partner Track`
        : `${cleanCode} Partner Institution`;

      if (isCompanyCode) {
        nextState.sponsorTrack = customName;
      } else {
        nextState.institution = customName;
      }

      nextState.affiliations = [
        {
          id: `aff-${Date.now()}`,
          name: customName,
          roleLabel: isCompanyCode ? "Corporate Track" : "Verified Institution",
          badge: isCompanyCode ? "Enrolled 🚀" : "Verified ✓",
          type: isCompanyCode ? "company" : "institution"
        },
        ...(profile.affiliations || []).filter((a) => a.name !== customName)
      ];
      updateSummary = `Redeemed access code ${cleanCode} and joined "${customName}".`;
    }

    setProfile(nextState);
    onRedeemJoinCode?.(nextState, updateSummary, cleanCode);
    setCodeMessage({
      text: `✅ ${updateSummary} Check Dashboard for updates.`,
      type: "success"
    });
    setInputCode("");

    setTimeout(() => setCodeMessage({ text: "", type: "" }), 4000);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveProfile?.(profile);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="inst-content-container">
      {/* 1. HERO BANNER */}
      <section
        className="header-banner"
        style={{
          background: "linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)",
          marginBottom: "24px",
          borderRadius: "20px",
          padding: "24px 30px",
          color: "#fff"
        }}
      >
        <div className="banner-left">
          <div
            className="banner-subtitle"
            style={{ fontSize: "11px", fontWeight: "700", opacity: 0.8, marginBottom: "4px" }}
          >
            SETTINGS • LEARNER AFFILIATION
          </div>
          <h1 className="banner-title" style={{ fontSize: "24px", margin: 0, color: "#ffffff" }}>
            Student Profile & Access Tokens
          </h1>
          <div className="banner-subtitle" style={{ color: "#ede9fe", marginTop: "4px" }}>
            Manage your personal profile and redeem institution or company join codes. Updates appear on your Dashboard.
          </div>
        </div>
      </section>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "24px",
          alignItems: "start"
        }}
      >
        {/* 2. JOIN INSTITUTION / COMPANY CARD */}
        <div
          className="inst-card"
          style={{
            padding: "28px",
            borderRadius: "16px",
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            boxShadow: "0 4px 6px -1px rgba(0,0,0,0.02)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
            <span style={{ fontSize: "24px" }}>🔑</span>
            <div>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
                Join Institution or Track
              </h3>
              <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                Enter a code like SUNRISE-2026, ECOTECH-PRO, FINGUARD-LABS, or RETAIL-PULSE.
              </p>
            </div>
          </div>

          <form onSubmit={handleVerifyCode} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <input
                type="text"
                placeholder="e.g. SUNRISE-2026 or ECOTECH-PRO"
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13.5px",
                  outline: "none",
                  boxSizing: "border-box",
                  textTransform: "uppercase"
                }}
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
              />
            </div>

            <button
              type="submit"
              style={{
                padding: "10px",
                background: "#7c3aed",
                color: "#ffffff",
                border: "none",
                borderRadius: "10px",
                fontWeight: 700,
                fontSize: "13px",
                cursor: "pointer"
              }}
            >
              Verify & Connect Token ➔
            </button>

            {codeMessage.text && (
              <div
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  fontSize: "12.5px",
                  fontWeight: 600,
                  background: codeMessage.type === "success" ? "#f0fdf4" : "#fef2f2",
                  color: codeMessage.type === "success" ? "#16a34a" : "#dc2626",
                  border: `1px solid ${codeMessage.type === "success" ? "#bbf7d0" : "#fecaca"}`
                }}
              >
                {codeMessage.text}
              </div>
            )}
          </form>

          {/* Current Verified Affiliations */}
          <div style={{ marginTop: "24px", borderTop: "1px solid #f1f5f9", paddingTop: "16px" }}>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#94a3b8",
                textTransform: "uppercase",
                letterSpacing: "0.5px"
              }}
            >
              Active Affiliations
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "10px" }}>
              {(profile.affiliations || []).map((aff) => (
                <div
                  key={aff.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: "#f8fafc",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0"
                  }}
                >
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{aff.name}</div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>{aff.roleLabel}</div>
                  </div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      background: aff.type === "company" ? "#f3e8ff" : "#dcfce7",
                      color: aff.type === "company" ? "#7c3aed" : "#166534",
                      padding: "2px 8px",
                      borderRadius: "6px"
                    }}
                  >
                    {aff.badge}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3. ACCOUNT DETAILS & PREFERENCES CARD */}
        <div
          className="inst-card"
          style={{
            padding: "28px",
            borderRadius: "16px",
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            boxShadow: "0 4px 6px -1px rgba(0,0,0,0.02)"
          }}
        >
          <h3 style={{ margin: "0 0 16px 0", fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
            Account Details & Preferences
          </h3>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div>
              <label style={{ display: "block", fontSize: "12.5px", fontWeight: 700, color: "#334155", marginBottom: "6px" }}>
                Full Name
              </label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13.5px",
                  boxSizing: "border-box"
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12.5px", fontWeight: 700, color: "#334155", marginBottom: "6px" }}>
                Student Email
              </label>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13.5px",
                  boxSizing: "border-box"
                }}
              />
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#334155", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={profile.notifications}
                onChange={(e) => setProfile({ ...profile, notifications: e.target.checked })}
              />
              Email reminders for milestone deadlines
            </label>

            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#334155", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={profile.aiHints}
                onChange={(e) => setProfile({ ...profile, aiHints: e.target.checked })}
              />
              Show real-time AI critique hints during drafting
            </label>

            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "6px" }}>
              <button
                type="submit"
                style={{
                  padding: "10px 18px",
                  background: "#7c3aed",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "10px",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: "pointer"
                }}
              >
                Save Preferences
              </button>
              {saved && (
                <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#16a34a" }}>
                  ✓ Saved & synced to Dashboard
                </span>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}