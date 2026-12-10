import type { AuthUser } from "./api";
import { readSession } from "./session";

export function hasRole(user: AuthUser | null | undefined, role: string): boolean {
  return Boolean(user?.roles?.some((r) => r.name === role));
}

export function isRequester(user: AuthUser | null | undefined): boolean {
  return hasRole(user, "requester");
}

export function getHomePathForUser(user: AuthUser | null | undefined): string {
  if (isRequester(user)) return "/requests";
  // Other profile spaces will be added later; keep a safe default.
  if (hasRole(user, "super-admin") || hasRole(user, "pmo") || hasRole(user, "approver")) return "/requests";
  return "/";
}

export function getSessionOrNull() {
  return readSession();
}
