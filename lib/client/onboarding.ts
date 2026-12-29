export type OnboardingLevel = "beginner" | "review";

export interface OnboardingProfile {
  level: OnboardingLevel;
  name: string;
  age: number;
  completedAt: string;
}

export const ONBOARDING_STORAGE_KEY = "shish.onboarding.v1";

export function parseOnboardingProfile(
  raw: string | null,
): OnboardingProfile | null {
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<OnboardingProfile>;

    if (
      (parsed.level !== "beginner" && parsed.level !== "review") ||
      typeof parsed.name !== "string" ||
      parsed.name.trim().length === 0 ||
      typeof parsed.age !== "number" ||
      !Number.isInteger(parsed.age) ||
      parsed.age < 5 ||
      parsed.age > 120 ||
      typeof parsed.completedAt !== "string"
    ) {
      return null;
    }

    return {
      age: parsed.age,
      completedAt: parsed.completedAt,
      level: parsed.level,
      name: parsed.name.trim(),
    };
  } catch {
    return null;
  }
}

export function loadOnboardingProfile(): OnboardingProfile | null {
  if (typeof window === "undefined") return null;

  try {
    return parseOnboardingProfile(
      window.localStorage.getItem(ONBOARDING_STORAGE_KEY),
    );
  } catch {
    return null;
  }
}

export function saveOnboardingProfile(profile: OnboardingProfile): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(
      ONBOARDING_STORAGE_KEY,
      JSON.stringify({
        age: profile.age,
        completedAt: profile.completedAt,
        level: profile.level,
        name: profile.name.trim(),
      }),
    );
  } catch {
    // Ignore storage quota or privacy-mode failures cleanly.
  }
}
