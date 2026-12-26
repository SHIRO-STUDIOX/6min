import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeConfigProvider } from "@/components/theme-customizer";
import { DirectionProvider } from "@/components/direction-provider";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: {
    default: "پنل مدیریت شیش",
    template: "%s · پنل مدیریت شیش",
  },
  description: "پنل مدیریت و گزارش‌گیری پلتفرم آموزشی شیش (6min).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      dir="rtl"
      lang="fa"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <body className="min-h-full" suppressHydrationWarning>
        <DirectionProvider dir="rtl">
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <ThemeConfigProvider>
              {children}
              <Toaster dir="rtl" position="bottom-left" />
            </ThemeConfigProvider>
          </ThemeProvider>
        </DirectionProvider>
      </body>
    </html>
  );
}
