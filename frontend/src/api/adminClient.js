// Platform admin API (/api/admin/*). Uses the shared authenticated client so
// requests carry the signed-in admin's token and refresh it when it expires.
import { authenticatedRequest } from "./apiClient";

function withQuery(path, params) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== "")
  ).toString();
  return query ? `${path}?${query}` : path;
}

// --- Dashboard --------------------------------------------------------------

export const getAdminStats = () => authenticatedRequest("/api/admin/stats");

// --- Users ------------------------------------------------------------------

// role: "student" | "mentor" | "institute" | "company" | "admin" (optional)
export const getUsers = (role, search) =>
  authenticatedRequest(withQuery("/api/admin/users", { role, q: search?.trim() }));

export const updateUserStatus = (userId, isActive) =>
  authenticatedRequest(`/api/admin/users/${userId}/status`, {
    method: "PATCH",
    body: { is_active: isActive },
  });

export const updateUserRole = (userId, role) =>
  authenticatedRequest(`/api/admin/users/${userId}/role`, {
    method: "PATCH",
    body: { role },
  });

// --- Organizations (institute / company sign-ups) ---------------------------

// status: "pending" | "approved" | "rejected" | "suspended" (optional)
// type:   "institute" | "company" (optional)
export const getOrganizations = (status, type) =>
  authenticatedRequest(withQuery("/api/admin/organizations", { status, type }));

export const approveOrganization = (orgId) =>
  authenticatedRequest(`/api/admin/organizations/${orgId}/approve`, { method: "POST" });

export const rejectOrganization = (orgId, reason) =>
  authenticatedRequest(`/api/admin/organizations/${orgId}/reject`, {
    method: "POST",
    body: { reason: reason || null },
  });

export const suspendOrganization = (orgId, reason) =>
  authenticatedRequest(`/api/admin/organizations/${orgId}/suspend`, {
    method: "POST",
    body: { reason: reason || null },
  });

// --- Challenges -------------------------------------------------------------

export const reviewChallenge = (challengeId, status, feedback) =>
  authenticatedRequest(`/api/admin/challenges/${challengeId}/approve`, {
    method: "PATCH",
    body: { status, feedback: feedback || null },
  });

// --- Audit log --------------------------------------------------------------

export const getAuditLogs = () => authenticatedRequest("/api/admin/audit-logs");
