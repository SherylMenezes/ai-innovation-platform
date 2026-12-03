import { useAuth } from "../context/AuthContext";

/**
 * Who is using an institute / company panel.
 *
 * Signed in with a portal account, this is the real organization from
 * /api/auth/portal/me (via AuthContext). In the ?institute / ?company
 * previews there is no organization, so `fallbackName` (the sample data's
 * name) is used and `isLive` is false.
 */
export default function useOrgIdentity(fallbackName = "") {
  const { user } = useAuth();
  const org = user?.organization ?? null;

  return {
    isLive: Boolean(org),
    orgName: org?.name || fallbackName,
    orgType: org?.type ?? null, // "institute" | "company"
    orgStatus: org?.status ?? null,
    website: org?.website ?? null,
    memberSince: org?.created_at ?? null,
    contactName: org ? user?.name ?? "" : "",
    contactEmail: org ? user?.email ?? "" : "",
  };
}

/** "Goa Tech Hub Incubator" -> "GT"; used for sidebar logos. */
export function orgInitials(name, fallback = "") {
  const words = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return fallback;
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase();
}
