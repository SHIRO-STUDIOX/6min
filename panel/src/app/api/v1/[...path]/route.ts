import { NextResponse, type NextRequest } from "next/server";

const DEFAULT_ORIGIN = "http://localhost:6006";

function resolveUpstreamOrigin(): string {
  const raw = process.env.SHISH_API_ORIGIN?.trim() || DEFAULT_ORIGIN;
  return new URL(raw).origin;
}

function getSetCookies(headers: Headers): string[] {
  const withGetSetCookie = headers as Headers & { getSetCookie?: () => string[] };
  if (typeof withGetSetCookie.getSetCookie === "function") {
    return withGetSetCookie.getSetCookie();
  }
  const single = headers.get("set-cookie");
  return single ? [single] : [];
}

function normalizeCookieForProxy(cookie: string, isHttps: boolean): string {
  // Strip Domain so the browser stores the cookie on the panel origin.
  let normalized = cookie.replace(/;\s*Domain=[^;]*/gi, "");
  if (!isHttps) {
    normalized = normalized.replace(/;\s*Secure\b/gi, "");
  }
  return normalized;
}

async function handleProxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const method = request.method.toUpperCase();
  const panelOrigin = new URL(request.url).origin;
  const reqOrigin = request.headers.get("origin");

  // Enforce same-origin on panel before forwarding with upstream origin.
  if (
    method !== "GET" &&
    method !== "HEAD" &&
    method !== "OPTIONS" &&
    reqOrigin &&
    reqOrigin !== panelOrigin
  ) {
    return NextResponse.json(
      {
        error: {
          code: "ORIGIN_REQUIRED",
          message: "درخواست نامعتبر (Same-Origin).",
        },
      },
      { status: 403 },
    );
  }

  let upstreamOrigin: string;
  try {
    upstreamOrigin = resolveUpstreamOrigin();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "PROXY_MISCONFIGURED",
          message: "پیکربندی SHISH_API_ORIGIN نامعتبر است.",
        },
      },
      { status: 500 },
    );
  }

  const incomingUrl = new URL(request.url);
  const targetUrl = `${upstreamOrigin}/api/v1/${path.map(encodeURIComponent).join("/")}${incomingUrl.search}`;

  const headers = new Headers();
  const forwardHeaders = [
    "accept",
    "content-type",
    "cookie",
    "x-expected-subject",
  ];
  for (const name of forwardHeaders) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  // Present upstream origin so 6min requireSameOrigin passes safely across local ports.
  headers.set("origin", upstreamOrigin);

  const hasBody = method !== "GET" && method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined;

  try {
    const upstreamResponse = await fetch(targetUrl, {
      method,
      headers,
      body,
      redirect: "manual",
    });

    const responseHeaders = new Headers();
    const contentType = upstreamResponse.headers.get("content-type");
    if (contentType) responseHeaders.set("content-type", contentType);
    const cacheControl = upstreamResponse.headers.get("cache-control");
    if (cacheControl) responseHeaders.set("cache-control", cacheControl);

    const isHttps = incomingUrl.protocol === "https:";
    for (const setCookie of getSetCookies(upstreamResponse.headers)) {
      responseHeaders.append(
        "set-cookie",
        normalizeCookieForProxy(setCookie, isHttps),
      );
    }

    const payload = await upstreamResponse.arrayBuffer();
    return new NextResponse(payload, {
      status: upstreamResponse.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "BACKEND_UNREACHABLE",
          message: "ارتباط با سرور اصلی 6min برقرار نشد. مطمئن شوید سرور روی پورت 6006 در حال اجراست.",
          retryable: true,
        },
      },
      { status: 502 },
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
export const OPTIONS = handleProxy;
