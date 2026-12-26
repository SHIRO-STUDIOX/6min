export type ShishUserProfile = {
  id: string;
  displayName: string;
  avatarKey: string | null;
  authMode: "mock" | "real";
};

export type ShishLessonAccess = {
  canStart: boolean;
  published: boolean;
  pedagogical: boolean;
  entitled: boolean;
  reason?: string;
};

export type ShishCatalogLesson = {
  id: string;
  number: number;
  title: string;
  published: boolean;
  demoOnly: boolean;
  score: number;
  videoCredited: boolean;
  access: ShishLessonAccess;
};

export type ShishLessonDetail = {
  id: string;
  number: number;
  title: string;
  revisionId: string;
  demoOnly: boolean;
  videoUrl: string | null;
  videoAssetId: string | null;
  durationMs: number | null;
  videoCredited: boolean;
  effectiveScore: number;
  stages: Array<{
    id: string;
    order: number;
    kind: "video" | "exercise" | "completion";
    exerciseType: string | null;
    completed: boolean;
    questions?: Array<{
      id: string;
      revision: number;
      publicConfig: Record<string, unknown>;
    }>;
  }>;
};

export type ShishProgress = {
  needsReview: string[];
  subject: { id: string; kind: "guest" | "user" };
  lessons: ShishCatalogLesson[];
  selectedContext: { lesson_id: string; stage_id: string | null } | null;
  activityDays: string[];
  currentLesson: string;
  lastActivity: {
    lesson_id: string;
    stage_id: string | null;
    source_route: string | null;
    updated_at: string;
  } | null;
  exercises: Array<{
    stageId: string;
    earnedFraction: number;
    bestFullScore: number | null;
    lastFullScore: number | null;
  }>;
};

export type OtpRequestResult = {
  challengeId: string;
  expiresIn: number;
  resendAfter: number;
  mode: string;
};

export type OtpVerifyResult = {
  authenticated: boolean;
  newAccount: boolean;
  recoveryGrant: string | null;
};

export type PasswordLoginResult = {
  authenticated: boolean;
  newAccount: boolean;
};

type ApiEnvelope<T> = {
  data?: T;
  error?: {
    code?: string;
    message?: string;
    requestId?: string;
    retryable?: boolean;
  };
};

const ERROR_MESSAGES_FA: Record<string, string> = {
  INVALID_AUTH_REQUEST: "شماره موبایل واردشده معتبر نیست.",
  RESEND_COOLDOWN: "لطفاً پیش از ارسال مجدد کد چند ثانیه صبر کنید.",
  RATE_LIMITED: "تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.",
  AUTHENTICATION_FAILED: "کد تأیید نامعتبر یا منقضی شده است.",
  AUTHENTICATION_REQUIRED: "برای ادامه باید وارد حساب کاربری خود شوید.",
  IDENTITY_REQUIRED: "نشست مهمان یا کاربری فعالی یافت نشد.",
  INVALID_CREDENTIALS: "شماره موبایل یا رمز عبور اشتباه است.",
  INVALID_PROFILE: "نام نمایشی واردشده معتبر نیست.",
  CONTENT_UNAVAILABLE: "این درس هنوز منتشر نشده یا در دسترس نیست.",
  ENTITLEMENT_REQUIRED: "دسترسی به این درس نیازمند تهیه دوره است.",
  ORIGIN_REQUIRED: "درخواست از مبدأ غیرمجاز ارسال شده است.",
  BACKEND_UNREACHABLE:
    "ارتباط با سرور اصلی 6min برقرار نشد. مطمئن شوید سرور روی پورت 6006 در حال اجراست.",
  SERVICE_UNAVAILABLE: "سرویس موقتاً در دسترس نیست.",
};

export class ShishApiError extends Error {
  constructor(
    public readonly code: string,
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ShishApiError";
  }
}

export function formatShishError(error: unknown): string {
  if (error instanceof ShishApiError) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "خطای غیرمنتظره‌ای رخ داد.";
}

async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      ...init,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ShishApiError(
      "BACKEND_UNREACHABLE",
      502,
      ERROR_MESSAGES_FA.BACKEND_UNREACHABLE,
    );
  }

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || payload?.error) {
    const code = payload?.error?.code ?? `HTTP_${response.status}`;
    const message =
      ERROR_MESSAGES_FA[code] ??
      payload?.error?.message ??
      "درخواست با خطا مواجه شد.";
    throw new ShishApiError(code, response.status, message);
  }

  if (payload?.data === undefined) {
    throw new ShishApiError("INVALID_RESPONSE", 502, "پاسخ نامعتبر از سرور.");
  }

  return payload.data;
}

export function requestOtp(input: {
  phone: string;
  purpose: "login" | "recover";
}) {
  return apiRequest<OtpRequestResult>("/auth/otp/request", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function verifyOtp(input: { challengeId: string; code: string }) {
  return apiRequest<OtpVerifyResult>("/auth/otp/verify", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function loginWithPassword(input: { phone: string; password: string }) {
  return apiRequest<PasswordLoginResult>("/auth/password/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function logoutSession() {
  return apiRequest<{ signedOut: boolean }>("/auth/logout", {
    method: "POST",
  });
}

export function fetchCurrentUser() {
  return apiRequest<ShishUserProfile>("/me", {
    method: "GET",
    cache: "no-store",
  });
}

export function updateCurrentUser(displayName: string) {
  return apiRequest<ShishUserProfile>("/me", {
    method: "PATCH",
    body: JSON.stringify({ displayName }),
  });
}

export function fetchHealth() {
  return apiRequest<{ ready: boolean }>("/health", {
    method: "GET",
    cache: "no-store",
  });
}

export function fetchCatalog() {
  return apiRequest<{ lessons: ShishCatalogLesson[] }>("/catalog", {
    method: "GET",
    cache: "no-store",
  });
}

export function fetchLessonDetail(lessonId: string) {
  return apiRequest<ShishLessonDetail>(
    `/lessons/${encodeURIComponent(lessonId)}`,
    {
      method: "GET",
      cache: "no-store",
    },
  );
}

export function fetchMyProgress() {
  return apiRequest<ShishProgress>("/me/progress", {
    method: "GET",
    cache: "no-store",
  });
}
