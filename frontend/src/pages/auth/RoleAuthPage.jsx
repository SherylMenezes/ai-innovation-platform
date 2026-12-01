import { useState } from "react";
import { ROLES } from "./roles";
import { generateOtp, portalLogin, registerOrganization } from "../../api/authClient";
import "./RoleAuthPage.css";

/**
 * Login / sign-up screen for one role.
 *
 * Institution, company and admin talk to the portal auth API directly:
 *   sign-up  -> email code (POST /api/auth/otp/generate)
 *            -> POST /api/auth/{institute|company}/register (account starts "pending")
 *   login    -> POST /api/auth/{institute|company|admin}/login -> onAuthenticated(tokens)
 *
 * The student form is still a UI preview: submitting it calls onSubmit, which
 * opens the existing student AuthPage.
 *
 * Props:
 *   role             "student" | "institution" | "company" | "admin"
 *   mode             "login" | "signup"   (admin is always login)
 *   onModeChange     (mode) => void
 *   onChangeRole     () => void           back to the role picker
 *   onBack           () => void           back to the landing page
 *   onSubmit         ({ role, mode, method, values }) => void   (student only)
 *   onAuthenticated  (tokens) => Promise   portal login succeeded
 */

const LEVELS = [
  { value: "grade_8_10", label: "Grade 8–10" },
  { value: "grade_11_12", label: "Grade 11–12" },
  { value: "graduate", label: "Graduate" },
  { value: "professional", label: "Professional" },
];

const PORTAL_ROLES = new Set(["institution", "company", "admin"]);

function Field({ id, label, hint, children }) {
  return (
    <div className="ra-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <span className="ra-hint">{hint}</span>}
    </div>
  );
}

function StudentSignupFields() {
  return (
    <>
      <Field id="name" label="Full name">
        <input id="name" name="name" autoComplete="name" required />
      </Field>
      <div className="ra-row">
        <Field id="email" label="Email">
          <input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field id="phone" label="Phone">
          <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+91" required />
        </Field>
      </div>
      <Field id="password" label="Password" hint="At least 8 characters">
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <div className="ra-row">
        <Field id="level" label="Learning level">
          <select id="level" name="academic_tier" defaultValue="" required>
            <option value="" disabled>Select your level</option>
            {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </Field>
        <Field id="invite" label="Institution code" hint="Optional, from your school or college">
          <input id="invite" name="invite_code" autoComplete="off" placeholder="e.g. SXC-4821" />
        </Field>
      </div>
    </>
  );
}

// Matches POST /api/auth/{institute|company}/register. The inputs stay
// mounted (only locked) once the code is sent, so their values are kept.
function OrganizationSignupFields({ role, locked }) {
  const orgLabel = role === "company" ? "Company name" : "Institution name";
  return (
    <fieldset className="ra-fieldset" disabled={locked}>
      <div className="ra-row">
        <Field id="org" label={orgLabel}>
          <input id="org" name="organization_name" autoComplete="organization" minLength={2} maxLength={255} required />
        </Field>
        <Field id="website" label="Website" hint="Optional">
          <input id="website" name="website" type="url" autoComplete="url" placeholder="https://" maxLength={255} />
        </Field>
      </div>
      <Field id="name" label="Your name">
        <input id="name" name="contact_name" autoComplete="name" minLength={2} maxLength={255} required />
      </Field>
      <div className="ra-row">
        <Field id="email" label="Work email">
          <input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field id="password" label="Password" hint="At least 8 characters">
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
        </Field>
      </div>
    </fieldset>
  );
}

function codeSentText(email, data) {
  const base = `We sent a 6-digit code to ${email}. Enter it below to finish signing up.`;
  // The backend only returns debug_code when the email provider is "mock".
  return data?.debug_code ? `${base} (Dev mode code: ${data.debug_code})` : base;
}

export default function RoleAuthPage({
  role = "student",
  mode = "login",
  onModeChange,
  onChangeRole,
  onBack,
  onSubmit,
  onAuthenticated,
}) {
  const meta = ROLES[role] ?? ROLES.student;
  const isAdmin = role === "admin";
  const isPortal = PORTAL_ROLES.has(role);
  const isSignup = mode === "signup" && !isAdmin;
  const [method, setMethod] = useState("password"); // student only: "password" | "otp"
  const [otpSent, setOtpSent] = useState(false);
  const [notice, setNotice] = useState(null); // { text, error? }
  const [busy, setBusy] = useState(false);
  const [registered, setRegistered] = useState(null); // backend sign-up message
  const [signupEmail, setSignupEmail] = useState("");

  const needsApproval = isSignup && isPortal;

  const run = async (task) => {
    setBusy(true);
    setNotice(null);
    try {
      await task();
    } catch (err) {
      setNotice({ text: err?.message || "Something went wrong. Please try again.", error: true });
    } finally {
      setBusy(false);
    }
  };

  const sendSignupCode = (email) =>
    run(async () => {
      const data = await generateOtp(email, "email", "registration");
      setSignupEmail(email);
      setOtpSent(true);
      setNotice({ text: codeSentText(email, data) });
    });

  const handlePortalSubmit = (values) => {
    if (!isSignup) {
      return run(async () => {
        const tokens = await portalLogin(role, values.email.trim(), values.password);
        await onAuthenticated?.(tokens);
      });
    }

    if (!otpSent) {
      return sendSignupCode(values.email.trim());
    }

    return run(async () => {
      const data = await registerOrganization(role, {
        organizationName: values.organization_name.trim(),
        website: values.website?.trim(),
        contactName: values.contact_name.trim(),
        email: signupEmail,
        password: values.password,
        code: values.code.trim(),
      });
      setRegistered(data?.message || "Thanks for signing up. You can log in once your account is approved.");
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(e.currentTarget).entries());

    if (isPortal) {
      // Disabled fieldsets leave their inputs out of FormData; read them directly.
      if (isSignup && otpSent) {
        for (const el of e.currentTarget.elements) {
          if (el.name && !(el.name in values)) values[el.name] = el.value;
        }
      }
      handlePortalSubmit(values);
      return;
    }

    if (onSubmit) {
      onSubmit({ role, mode: isSignup ? "signup" : "login", method, values });
    } else {
      setNotice({ text: "UI preview only: connect this form to the auth API." });
    }
  };

  const sendStudentOtp = () => {
    setOtpSent(true);
    setNotice({ text: "A 6-digit code has been sent (preview only)." });
  };

  const submitLabel = busy
    ? "Please wait…"
    : isSignup
      ? isPortal && !otpSent
        ? "Send verification code"
        : `Create ${meta.label.toLowerCase()} account`
      : "Sign in";

  return (
    <div className={`ra-page ra-page--${meta.key}`}>
      <aside className="ra-side">
        <button type="button" className="ra-back" onClick={onBack}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
          Back to home
        </button>

        <div className="ra-side-body">
          <span className="ra-side-icon">{meta.icon}</span>
          <span className="ra-side-role">{meta.label}</span>
          <h1 className="ra-side-title">{isSignup ? meta.signupTitle : meta.loginTitle}</h1>
          <ul className="ra-perks">
            {meta.perks.map((p) => (
              <li key={p}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
                  strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
                {p}
              </li>
            ))}
          </ul>
        </div>

        <p className="ra-side-foot">AI Innovation Platform</p>
      </aside>

      <main className="ra-main">
        <div className="ra-card">
          {registered ? (
            <div className="ra-done" role="status">
              <h2>Application received</h2>
              <p>{registered}</p>
              <p className="ra-hint">
                We'll review <strong>{signupEmail}</strong>. Once approved, sign in with the email and password you just set.
              </p>
              <button type="button" className="ra-btn ra-btn--primary" onClick={() => onModeChange?.("login")}>
                Go to sign in
              </button>
            </div>
          ) : (
            <>
              <div className="ra-card-head">
                <span className="ra-chip">
                  {meta.label}
                  {!isAdmin && (
                    <button type="button" onClick={onChangeRole}>Change</button>
                  )}
                </span>
                <h2>{isSignup ? "Create your account" : "Sign in"}</h2>
                {!isAdmin && (
                  <p className="ra-switch">
                    {isSignup ? "Already have an account? " : "New here? "}
                    <button type="button" onClick={() => onModeChange?.(isSignup ? "login" : "signup")}>
                      {isSignup ? "Log in" : "Create an account"}
                    </button>
                  </p>
                )}
              </div>

              {isAdmin && (
                <div className="ra-banner ra-banner--admin" role="note">
                  Restricted area. Every admin sign-in, including failed attempts, is logged.
                </div>
              )}

              {needsApproval && (
                <div className="ra-banner" role="note">
                  Your {meta.label.toLowerCase()} account will be reviewed by our team. You can sign in once it's approved.
                </div>
              )}

              <form className="ra-form" onSubmit={handleSubmit} aria-busy={busy}>
                {isSignup ? (
                  isPortal ? (
                    <>
                      <OrganizationSignupFields role={role} locked={otpSent || busy} />
                      {otpSent && (
                        <div className="ra-otp">
                          <Field id="code" label="6-digit code">
                            <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code"
                              pattern="[0-9]{4,10}" maxLength={10} placeholder="••••••" required autoFocus />
                          </Field>
                          <button type="button" className="ra-btn ra-btn--ghost" disabled={busy}
                            onClick={() => sendSignupCode(signupEmail)}>
                            Resend code
                          </button>
                        </div>
                      )}
                      {otpSent && (
                        <button type="button" className="ra-text-link" disabled={busy}
                          onClick={() => { setOtpSent(false); setNotice(null); }}>
                          Change details
                        </button>
                      )}
                    </>
                  ) : (
                    <StudentSignupFields />
                  )
                ) : isPortal ? (
                  <>
                    <Field id="email" label="Email">
                      <input id="email" name="email" type="email" autoComplete="email" required />
                    </Field>
                    <Field id="password" label="Password">
                      <input id="password" name="password" type="password" autoComplete="current-password" required />
                    </Field>
                  </>
                ) : (
                  <>
                    <div className="ra-method" role="tablist" aria-label="Sign-in method">
                      <button type="button" role="tab" aria-selected={method === "password"}
                        className={method === "password" ? "is-active" : ""}
                        onClick={() => { setMethod("password"); setOtpSent(false); setNotice(null); }}>
                        Password
                      </button>
                      <button type="button" role="tab" aria-selected={method === "otp"}
                        className={method === "otp" ? "is-active" : ""}
                        onClick={() => { setMethod("otp"); setNotice(null); }}>
                        One-time code
                      </button>
                    </div>

                    <Field id="identifier" label={method === "otp" ? "Email or phone" : "Email"}>
                      <input id="identifier" name="identifier" type={method === "otp" ? "text" : "email"}
                        autoComplete={method === "otp" ? "username" : "email"} required />
                    </Field>

                    {method === "password" && (
                      <Field id="password" label="Password">
                        <input id="password" name="password" type="password" autoComplete="current-password" required />
                      </Field>
                    )}

                    {method === "otp" && (
                      <div className="ra-otp">
                        <Field id="otp" label="6-digit code">
                          <input id="otp" name="otp" inputMode="numeric" autoComplete="one-time-code"
                            pattern="[0-9]{6}" maxLength={6} placeholder="••••••" required={otpSent} />
                        </Field>
                        <button type="button" className="ra-btn ra-btn--ghost" onClick={sendStudentOtp}>
                          {otpSent ? "Resend code" : "Send code"}
                        </button>
                      </div>
                    )}

                    {method === "password" && (
                      <button type="button" className="ra-text-link">Forgot password?</button>
                    )}
                  </>
                )}

                {notice && (
                  <p className={`ra-notice${notice.error ? " ra-notice--error" : ""}`}
                    role={notice.error ? "alert" : "status"}>
                    {notice.text}
                  </p>
                )}

                <button type="submit" className="ra-btn ra-btn--primary" disabled={busy}>
                  {submitLabel}
                </button>

                {isSignup && (
                  <p className="ra-legal">
                    By creating an account you agree to the Terms of Service and Privacy Policy.
                  </p>
                )}
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
