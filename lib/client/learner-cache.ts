import type { Learner } from "../contracts/experience";

const LEARNER_CACHE_TTL_MS = 30_000;
const IDENTITY_HINT_KEY = "shish:has-identity";

let cached: { value: Learner; at: number } | null = null;
let cacheEpoch = 0;

export function getLearnerCacheEpoch(): number {
  return cacheEpoch;
}

export function getCachedLearner(): Learner | null {
  if (!cached) return null;
  if (Date.now() - cached.at >= LEARNER_CACHE_TTL_MS) {
    cached = null;
    return null;
  }
  return cached.value;
}

export function setCachedLearner(value: Learner): void {
  cached = { value, at: Date.now() };
}

export function invalidateLearnerCache(): void {
  cacheEpoch += 1;
  cached = null;
}

export function hasIdentityHint(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(IDENTITY_HINT_KEY) === "1";
  } catch {
    return false;
  }
}

export function setIdentityHint(active: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (active) window.sessionStorage.setItem(IDENTITY_HINT_KEY, "1");
    else window.sessionStorage.removeItem(IDENTITY_HINT_KEY);
  } catch {}
}
