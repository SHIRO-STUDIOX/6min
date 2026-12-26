"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  IconCheck,
  IconExternalLink,
  IconEye,
  IconLock,
  IconRefresh,
  IconSearch,
} from "@tabler/icons-react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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
  fetchLessonDetail,
  formatShishError,
  type ShishCatalogLesson,
  type ShishLessonDetail,
} from "@/lib/shish-api";

const CLASSROOM_BASE_URL =
  process.env.NEXT_PUBLIC_SHISH_APP_URL ?? "http://localhost:6006";

export default function LessonsPage() {
  const [lessons, setLessons] = React.useState<ShishCatalogLesson[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<
    "all" | "published" | "unpublished" | "canStart"
  >("all");
  const [detail, setDetail] = React.useState<ShishLessonDetail | null>(null);
  const [detailLoading, setDetailLoading] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchCatalog();
      setLessons(res.lessons);
    } catch (error) {
      toast.error(formatShishError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function inspectLesson(lessonId: string) {
    setDetailLoading(true);
    try {
      const res = await fetchLessonDetail(lessonId);
      setDetail(res);
    } catch (error) {
      toast.error(formatShishError(error));
    } finally {
      setDetailLoading(false);
    }
  }

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return lessons.filter((item) => {
      if (filter === "published" && !item.published) return false;
      if (filter === "unpublished" && item.published) return false;
      if (filter === "canStart" && !item.access.canStart) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        String(item.number).includes(q)
      );
    });
  }, [lessons, query, filter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="کاتالوگ ۶۰ درس شیش (shish-de-60)"
        description="فهرست کامل جایگاه‌های آموزشی خوانده‌شده از سرور 6min به‌همراه وضعیت انتشار، دسترسی و ساختار مراحل."
      >
        <Button variant="outline" disabled={loading} onClick={() => void load()}>
          <IconRefresh className={loading ? "size-4 animate-spin" : "size-4"} />
          به‌روزرسانی
        </Button>
      </PageHeader>

      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <IconSearch className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="جستجو بر اساس شماره یا عنوان درس…"
                className="ps-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                size="sm"
                variant={filter === "all" ? "default" : "outline"}
                onClick={() => setFilter("all")}
              >
                همه ({lessons.length})
              </Button>
              <Button
                size="sm"
                variant={filter === "published" ? "default" : "outline"}
                onClick={() => setFilter("published")}
              >
                منتشرشده ({lessons.filter((l) => l.published).length})
              </Button>
              <Button
                size="sm"
                variant={filter === "canStart" ? "default" : "outline"}
                onClick={() => setFilter("canStart")}
              >
                قابل شروع ({lessons.filter((l) => l.access.canStart).length})
              </Button>
              <Button
                size="sm"
                variant={filter === "unpublished" ? "default" : "outline"}
                onClick={() => setFilter("unpublished")}
              >
                منتشرنشده ({lessons.filter((l) => !l.published).length})
              </Button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
              {loading
                ? "در حال بارگذاری کاتالوگ از سرور 6min..."
                : "درسی با این فیلتر پیدا نشد یا سرور 6min در دسترس نیست."}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>شناسه</TableHead>
                  <TableHead>عنوان کوتاه</TableHead>
                  <TableHead>وضعیت انتشار</TableHead>
                  <TableHead>نوع محتوا</TableHead>
                  <TableHead>دسترسی</TableHead>
                  <TableHead>امتیاز</TableHead>
                  <TableHead className="text-end">ابزار</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((lesson) => (
                  <TableRow key={lesson.id}>
                    <TableCell className="tabular-nums font-medium">
                      {lesson.number}
                    </TableCell>
                    <TableCell dir="ltr" className="font-mono text-xs text-muted-foreground">
                      {lesson.id}
                    </TableCell>
                    <TableCell className="font-medium">{lesson.title}</TableCell>
                    <TableCell>
                      {lesson.published ? (
                        <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                          <IconCheck className="size-3" /> منتشرشده
                        </Badge>
                      ) : (
                        <Badge variant="outline">منتشرنشده</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {lesson.demoOnly ? "آزمایشی (Demo)" : "اصلی"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {lesson.access.canStart ? (
                        <Badge variant="secondary">باز</Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground">
                          <IconLock className="size-3" />{" "}
                          {lesson.access.reason ?? "قفل"}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums">{lesson.score}٪</TableCell>
                    <TableCell className="text-end">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!lesson.access.canStart || detailLoading}
                          onClick={() => void inspectLesson(lesson.id)}
                        >
                          <IconEye className="size-3.5" /> جزئیات
                        </Button>
                        <Button asChild size="sm" variant="ghost">
                          <a
                            href={`${CLASSROOM_BASE_URL}/classroom/${lesson.id}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <IconExternalLink className="size-3.5" />
                          </a>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              درس {detail?.number}: {detail?.title}
            </DialogTitle>
            <DialogDescription>
              شناسه:{" "}
              <span dir="ltr" className="font-mono">
                {detail?.id}
              </span>{" "}
              · نسخه محتوا:{" "}
              <span dir="ltr" className="font-mono">
                {detail?.revisionId}
              </span>
            </DialogDescription>
          </DialogHeader>

          {detail && (
            <div className="space-y-3 text-sm">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">
                  مدت ویدیو:{" "}
                  {detail.durationMs
                    ? `${Math.round(detail.durationMs / 1000)} ثانیه`
                    : "نامشخص"}
                </Badge>
                <Badge variant="outline">
                  امتیاز مؤثر: {detail.effectiveScore}٪
                </Badge>
              </div>

              <div className="space-y-2">
                <p className="font-medium">مراحل درس ({detail.stages.length} مرحله):</p>
                {detail.stages.map((stage) => (
                  <div
                    key={stage.id}
                    className="flex items-center justify-between rounded-lg border px-3 py-2"
                  >
                    <div>
                      <p className="font-medium">
                        مرحله {stage.order + 1}: {stage.kind}
                        {stage.exerciseType ? ` (${stage.exerciseType})` : ""}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {stage.questions
                          ? `${stage.questions.length} سؤال عمومی`
                          : "بدون سؤال"}
                      </p>
                    </div>
                    <Badge variant={stage.completed ? "default" : "outline"}>
                      {stage.completed ? "تکمیل‌شده" : "در انتظار"}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
