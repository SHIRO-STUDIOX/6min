import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const metadata = { title: "بازیابی رمز عبور" };

export default function ForgotPasswordPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">
          فراموشی رمز عبور
        </h1>
        <p className="text-sm text-muted-foreground">
          شماره موبایل خود را وارد کنید تا راهنمای بازیابی ارسال شود.
        </p>
      </div>

      <form className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="phone">شماره موبایل</Label>
          <Input id="phone" type="tel" dir="ltr" placeholder="09123456789" />
        </div>
        <Button asChild className="w-full">
          <Link href="/login">ارسال کد بازیابی</Link>
        </Button>
      </form>

      <Link
        href="/login"
        className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <IconArrowRight className="size-4" /> بازگشت به صفحه ورود
      </Link>
    </div>
  );
}
