import { getStoredAccessToken } from "./authClient";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8001";

async function adminFetch(path, options = {}) {
  const token = getStoredAccessToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.detail || "Admin request failed.");
  }
  return res.json();
}

export const getAdminStats = () => adminFetch("/api/admin/stats");

export const getUsers = (role, search) => {
  const params = new URLSearchParams();
  if (role) params.append("role", role);
  if (search) params.append("search", search);
  return adminFetch(`/api/admin/users?${params.toString()}`);
};

export const updateUserStatus = (userId, isActive) =>
  adminFetch(`/api/admin/users/${userId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ is_active: isActive }),
  });

export const updateUserRole = (userId, role) =>
  adminFetch(`/api/admin/users/${userId}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });

export const verifyOrg = (orgId, isVerified) =>
  adminFetch(`/api/admin/organizations/${orgId}/verify`, {
    method: "PATCH",
    body: JSON.stringify({ is_verified: isVerified }),
  });

export const reviewChallenge = (challengeId, status, feedback) =>
  adminFetch(`/api/admin/challenges/${challengeId}/approve`, {
    method: "PATCH",
    body: JSON.stringify({ status, feedback }),
  });

export const getAuditLogs = () => adminFetch("/api/admin/audit-logs");