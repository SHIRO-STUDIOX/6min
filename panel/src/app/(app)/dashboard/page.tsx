"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  IconBook2,
  IconCheck,
  IconExternalLink,
  IconLock,
  IconLogin,
  IconRefresh,
  IconServer,
  IconSparkles,
  IconUserCheck,
  IconVideo,
} from "@tabler/icons-react";

import { PageHeader } from "@/components/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  fetchCatalog,
  fetchCurrentUser,
  fetchHealth,
  fetchMyProgress,
  formatShishError,
  type ShishCatalogLesson,
  type ShishProgress,
  type ShishUserProfile,
} from "@/lib/shish-api";

type LoadState = {
  loading: boolean;
  backendReady: boolean | null;
  backendError: string | null;
  lessons: ShishCatalogLesson[];
  user: ShishUserProfile | null;
  progress: ShishProgress | null;
};

const CLASSROOM_BASE_URL =
  process.env.NEXT_PUBLIC_SHISH_APP_URL ?? "http://localhost:6006";

export default function DashboardPage() {
  const [filter, setFilter] = React.useState<"all" | "published" | "draft">("all");
  const [state, setState] = React.useState<LoadState>({
    loading: true,
    backendReady: null,
    backendError: null,
    lessons: [],
    user: null,
    progress: null,
  });

  const loadDashboard = React.useCallback(async (showToast = false) => {
    setState((prev) => ({ ...prev, loading: true }));

    const [healthRes, catalogRes, userRes, progressRes] = await Promise.allSettled([
      fetchHealth(),
      fetchCatalog(),
      fetchCurrentUser(),
      fetchMyProgress(),
    ]);

    const backendReady =
      healthRes.status === "fulfilled" ? healthRes.value.ready : false;
    const lessons =
      catalogRes.status === "fulfilled" ? catalogRes.value.lessons : [];
    const user = userRes.status === "fulfilled" ? userRes.value : null;
    const progress =
      progressRes.status === "fulfilled" ? progressRes.value : null;

    let backendError: string | null = null;
    if (healthRes.status === "rejected") {
      backendError = formatShishError(healthRes.reason);
    } else if (catalogRes.status === "rejected") {
      backendError = formatShishError(catalogRes.reason);
    }

    setState({
      loading: false,
      backendReady,
      backendError,
      lessons,
      user,
      progress,
    });

    if (showToast) {
      if (backendError) {
        toast.error("به‌روزرسانی با خطا مواجه شد", {
          description: backendError,
        });
      } else {
        toast.success("اطلاعات از سرور 6min به‌روزرسانی شد.");
      }
    }
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDashboard(false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadDashboard]);

  const totalLessons = state.lessons.length;
  const publishedLessons = state.lessons.filter((l) => l.published);
  const demoLessons = state.lessons.filter((l) => l.demoOnly);
  const unlockedLessons = state.lessons.filter((l) => l.access.canStart);

  const visibleLessons = React.useMemo(() => {
    const base =
      filter === "published"
        ? publishedLessons
        : filter === "draft"
          ? state.lessons.filter((l) => !l.published)
          : state.lessons;
    return base.slice(0, 12);
  }, [filter, publishedLessons, state.lessons]);

  const endpoints = [
    {
      path: "/api/v1/health",
      label: "وضعیت سلامت و دیتابیس",
      ok: state.backendReady === true,
    },
    {
      path: "/api/v1/catalog",
      label: "کاتالوگ ۶۰ درس دوره آلمانی",
      ok: state.lessons.length > 0,
    },
    {
      path: "/api/v1/me",
      label: "نشست و پروفایل کاربر",
      ok: state.user !== null,
    },
    {
      path: "/api/v1/me/progress",
      label: "پیشرفت یادگیری و روزهای فعالیت",
      ok: state.progress !== null,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="داشبورد مدیریت شیش (6min)"
        description="نمای زنده از وضعیت بک‌اند، کاتالوگ ۶۰ درسی آلمانی و نشست فعال شما در پروژه شیش."
      >
        <Button
          variant="outline"
          disabled={state.loading}
          onClick={() => void loadDashboard(true)}
        >
          <IconRefresh className={state.loading ? "size-4 animate-spin" : "size-4"} />
          به‌روزرسانی از سرور
        </Button>
        <Button asChild>
          <Link href="/lessons">
            <IconBook2 className="size-4" /> مشاهده همه ۶۰ درس
          </Link>
        </Button>
      </PageHeader>

      {state.backendError && (
        <Alert variant="destructive">
          <IconServer className="size-4" />
          <AlertTitle>سرور اصلی 6min در دسترس نیست</AlertTitle>
          <AlertDescription>
            {state.backendError} — برای دریافت اطلاعات زنده، در ریشه پروژه دستور{" "}
            <code dir="ltr" className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
              npm run dev
            </code>{" "}
            را اجرا کنید تا بک‌اند روی پورت <span dir="ltr">6006</span> بالا بیاید.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="space-y-2 pt-1">
            <p className="text-sm font-medium text-muted-foreground">
              کل جایگاه‌های دوره
            </p>
            <div className="flex items-end justify-between gap-2">
              <span className="text-3xl font-semibold tabular-nums">
                {state.loading ? "…" : totalLessons || 60}
              </span>
              <Badge variant="secondary" dir="ltr">
                shish-de-60
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              ظرفیت کامل کورس ۶۰ درسی شیش
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2 pt-1">
            <p className="text-sm font-medium text-muted-foreground">
              درس‌های منتشرشده
            </p>
            <div className="flex items-end justify-between gap-2">
              <span className="text-3xl font-semibold tabular-nums">
                {state.loading ? "…" : publishedLessons.length}
              </span>
              <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                فعال در کاتالوگ
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {demoLessons.length} درس به‌صورت آزمایشی (demoOnly) علامت‌گذاری شده‌اند
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2 pt-1">
            <p className="text-sm font-medium text-muted-foreground">
              وضعیت نشست و حساب
            </p>
            <div className="flex items-end justify-between gap-2">
              <span className="truncate text-xl font-semibold">
                {state.user
                  ? state.user.displayName || "کاربر شیش"
                  : "احراز هویت نشده"}
              </span>
              <Badge variant={state.user ? "default" : "outline"}>
                {state.user ? state.user.authMode : "مهمان / آفلاین"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {state.user ? (
                <span>
                  {unlockedLessons.length} درس قابل شروع ·{" "}
                  {state.progress?.activityDays.length ?? 0} روز فعالیت ثبت‌شده
                </span>
              ) : (
                <Link href="/login" className="text-primary hover:underline">
                  ورود با شماره موبایل و کد OTP ←
                </Link>
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2 pt-1">
            <p className="text-sm font-medium text-muted-foreground">
              سلامت بک‌اند و دیتابیس
            </p>
            <div className="flex items-end justify-between gap-2">
              <span className="text-2xl font-semibold">
                {state.loading
                  ? "در حال بررسی..."
                  : state.backendReady
                    ? "آنلاین"
                    : "آفلاین"}
              </span>
              <Badge
                variant={state.backendReady ? "secondary" : "destructive"}
                dir="ltr"
              >
                :6006
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              پراکسی هم‌مبدأ روی{" "}
              <code dir="ltr" className="font-mono">
                /api/v1/*
              </code>{" "}
              متصل است
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>وضعیت درس‌های کورس شیش</CardTitle>
            <CardDescription>
              داده‌های زنده از اندپوینت{" "}
              <code dir="ltr" className="font-mono">
                GET /api/v1/catalog
              </code>{" "}
              (نمایش ۱۲ مورد اول)
            </CardDescription>
            <CardAction>
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant={filter === "all" ? "default" : "outline"}
                  onClick={() => setFilter("all")}
                >
                  همه
                </Button>
                <Button
                  size="sm"
                  variant={filter === "published" ? "default" : "outline"}
                  onClick={() => setFilter("published")}
                >
                  منتشرشده ({publishedLessons.length})
                </Button>
                <Button
                  size="sm"
                  variant={filter === "draft" ? "default" : "outline"}
                  onClick={() => setFilter("draft")}
                >
                  منتشرنشده
                </Button>
              </div>
            </CardAction>
          </CardHeader>
          <CardContent>
            {visibleLessons.length === 0 ? (
              <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                {state.loading
                  ? "در حال دریافت لیست درس‌ها از بک‌اند 6min..."
                  : "درسی برای نمایش وجود ندارد یا سرور 6min در حال اجرا نیست."}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>درس</TableHead>
                    <TableHead>شناسه</TableHead>
                    <TableHead>انتشار</TableHead>
                    <TableHead>دسترسی</TableHead>
                    <TableHead>امتیاز من</TableHead>
                    <TableHead className="text-end">عملیات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleLessons.map((lesson) => (
                    <TableRow key={lesson.id}>
                      <TableCell className="font-medium">
                        درس {lesson.number}: {lesson.title}
                      </TableCell>
                      <TableCell dir="ltr" className="font-mono text-xs text-muted-foreground">
                        {lesson.id}
                      </TableCell>
                      <TableCell>
                        {lesson.published ? (
                          <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            <IconCheck className="size-3" /> منتشرشده
                          </Badge>
                        ) : (
                          <Badge variant="outline">پیش‌نویس</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {lesson.access.canStart ? (
                          <Badge variant="secondary">
                            <IconVideo className="size-3" /> قابل اجرا
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground">
                            <IconLock className="size-3" />{" "}
                            {lesson.access.reason ?? "قفل"}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {lesson.score}٪
                      </TableCell>
                      <TableCell className="text-end">
                        <Button asChild variant="ghost" size="sm">
                          <a
                            href={`${CLASSROOM_BASE_URL}/classroom/${lesson.id}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            کلاس <IconExternalLink className="size-3.5" />
                          </a>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>وضعیت اتصال به APIهای شیش</CardTitle>
              <CardDescription>
                اندپوینت‌های متصل‌شده به این پنل
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {endpoints.map((ep) => (
                <div
                  key={ep.path}
                  className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{ep.label}</p>
                    <p dir="ltr" className="truncate font-mono text-xs text-muted-foreground">
                      {ep.path}
                    </p>
                  </div>
                  <Badge variant={ep.ok ? "secondary" : "outline"}>
                    {ep.ok ? "متصل" : "در انتظار"}
                  </Badge>
                </div>
              ))}

              <div className="flex flex-wrap gap-2 pt-2">
                {!state.user ? (
                  <Button asChild size="sm" className="w-full">
                    <Link href="/login">
                      <IconLogin className="size-4" /> ورود با حساب شیش
                    </Link>
                  </Button>
                ) : (
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href="/profile">
                      <IconUserCheck className="size-4" /> مدیریت پروفایل و پیشرفت من
                    </Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <IconSparkles className="size-4 text-primary" />
                مسیر تکمیل پنل ادمین
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p>
                احراز هویت OTP/رمز، سلامت سیستم، کاتالوگ ۶۰ درس و پروفایل/پیشرفت کاربر به بک‌اند واقعی{" "}
                <span dir="ltr" className="font-mono text-foreground">
                  6min
                </span>{" "}
                متصل شده‌اند.
              </p>
              <p>
                بخش‌های «زبان‌آموزان»، «سفارش‌ها» و «پشتیبانی» در منو فعلاً نمای آمادهٔ قالب هستند تا در مرحلهٔ بعدی روت‌های ادمین{" "}
                <span dir="ltr" className="font-mono text-foreground">
                  /api/v1/admin/*
                </span>{" "}
                و نقش ادمین در بک‌اند اضافه شوند.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
