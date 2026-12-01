const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8001";


// ============================================================
// TOKEN STORAGE
// ============================================================

const ACCESS_TOKEN_KEY = "access_token";
const REFRESH_TOKEN_KEY = "refresh_token";


export function getStoredAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}


export function getStoredRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}


export function storeTokens(accessToken, refreshToken) {
  if (accessToken) {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  }

  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
}


export function clearStoredTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}


// ============================================================
// GENERIC REQUEST HELPER
// ============================================================

async function request(
  path,
  {
    method = "GET",
    body,
    headers = {},
  } = {}
) {
  let response;

  try {
    response = await fetch(
      `${API_BASE_URL}${path}`,
      {
        method,
        headers: {
          ...headers,
          ...(body !== undefined
            ? {
                "Content-Type": "application/json",
              }
            : {}),
        },
        body:
          body !== undefined
            ? JSON.stringify(body)
            : undefined,
      }
    );
  } catch {
    throw new Error(
      "Could not reach the backend — is the server running?"
    );
  }

  let data = null;

  try {
    data = await response.json();
  } catch {
    // No JSON response.
  }

  if (!response.ok) {
    const detail = extractErrorDetail(data);

    throw new Error(
      detail || `Request failed (${response.status}).`
    );
  }

  return data;
}


function extractErrorDetail(data) {
  if (!data || !data.detail) {
    return "";
  }

  if (Array.isArray(data.detail)) {
    return data.detail
      .map(
        (item) =>
          item.msg || JSON.stringify(item)
      )
      .join("; ");
  }

  return data.detail;
}


// ============================================================
// OTP
// ============================================================

// POST /api/auth/otp/generate
export function generateOtp(
  identifier,
  channel,
  purpose
) {
  return request(
    "/api/auth/otp/generate",
    {
      method: "POST",
      body: {
        identifier,
        channel,
        purpose,
      },
    }
  );
}


// POST /api/auth/otp/verify
export function verifyOtp(
  identifier,
  channel,
  purpose,
  code
) {
  return request(
    "/api/auth/otp/verify",
    {
      method: "POST",
      body: {
        identifier,
        channel,
        purpose,
        code,
      },
    }
  );
}


// ============================================================
// REGISTRATION
// ============================================================

// POST /api/auth/register
export function register({
  name,
  email,
  password,
  code,
  academicTier,
  institutionName,
}) {
  return request(
    "/api/auth/register",
    {
      method: "POST",
      body: {
        name,
        email,
        password,
        channel: "email",
        code,
        academic_tier: academicTier,
        institution_name:
          institutionName || null,
      },
    }
  );
}


// ============================================================
// LOGIN
// ============================================================

// POST /api/auth/login
export async function login(
  email,
  password
) {
  const data = await request(
    "/api/auth/login",
    {
      method: "POST",
      body: {
        email,
        password,
      },
    }
  );

  // Save the tokens returned by the backend.
  if (
    data?.access_token ||
    data?.refresh_token
  ) {
    storeTokens(
      data.access_token,
      data.refresh_token
    );
  }

  return data;
}


// ============================================================
// PORTAL ACCOUNTS (institute / company / platform admin)
// ============================================================

// The frontend calls institutes "institution"; the backend's role and
// URL segment is "institute".
const PORTAL_SEGMENTS = {
  institution: "institute",
  institute: "institute",
  company: "company",
  admin: "admin",
};

// Backend roles that sign in through the portal endpoints.
export const PORTAL_ROLES = new Set(["institute", "company", "admin"]);

function portalSegment(role) {
  const segment = PORTAL_SEGMENTS[role];
  if (!segment) {
    throw new Error(`Unknown portal role: ${role}`);
  }
  return segment;
}

// POST /api/auth/{institute|company}/register
// Needs a registration OTP sent to `email` first (generateOtp).
// The organization is created as "pending" and can't log in until a
// platform admin approves it.
export function registerOrganization(
  role,
  {
    organizationName,
    website,
    contactName,
    email,
    password,
    code,
  }
) {
  const segment = portalSegment(role);
  if (segment === "admin") {
    throw new Error("Admins can't sign up.");
  }

  return request(
    `/api/auth/${segment}/register`,
    {
      method: "POST",
      body: {
        organization_name: organizationName,
        website: website || null,
        contact_name: contactName,
        email,
        password,
        code,
      },
    }
  );
}


// POST /api/auth/{institute|company|admin}/login
// Returns { access_token, refresh_token, token_type, user }.
export function portalLogin(role, email, password) {
  return request(
    `/api/auth/${portalSegment(role)}/login`,
    {
      method: "POST",
      body: { email, password },
    }
  );
}


// GET /api/auth/portal/me
// Portal user with permissions and organization details.
export function getPortalMe(token) {
  const accessToken =
    token || getStoredAccessToken();

  return request(
    "/api/auth/portal/me",
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
}


// ============================================================
// REFRESH ACCESS TOKEN
// ============================================================

// POST /api/auth/refresh
export async function refreshAccessToken(
  refreshToken
) {
  if (!refreshToken) {
    throw new Error(
      "No refresh token available."
    );
  }

  const data = await request(
    "/api/auth/refresh",
    {
      method: "POST",
      body: {
        refresh_token: refreshToken,
      },
    }
  );

  // Store the newly issued tokens.
  if (
    data?.access_token ||
    data?.refresh_token
  ) {
    storeTokens(
      data.access_token,
      data.refresh_token || refreshToken
    );
  }

  return data;
}


// ============================================================
// LOGOUT
// ============================================================

export function logout() {
  clearStoredTokens();
}


// ============================================================
// USER PROFILE
// ============================================================

// GET /api/user/profile
export async function getProfile(token) {
  const accessToken =
    token || getStoredAccessToken();

  return request(
    "/api/user/profile",
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
}