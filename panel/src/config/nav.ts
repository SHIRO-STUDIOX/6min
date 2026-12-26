import {
  IconLayoutDashboard,
  IconBook2,
  IconChartBar,
  IconUsers,
  IconShoppingCart,
  IconFileInvoice,
  IconTag,
  IconLifebuoy,
  IconShieldLock,
  IconUserCircle,
  IconSettings,
  IconBell,
  IconLockAccess,
  IconSparkles,
  IconRocket,
  type Icon,
} from "@tabler/icons-react";

export type Workspace = {
  name: string;
  plan: string;
  icon: Icon;
};

export const workspaces: Workspace[] = [
  { name: "شیش · دوره آلمانی", plan: "shish-de-60", icon: IconSparkles },
  { name: "بک‌اند محلی 6min", plan: "localhost:6006", icon: IconRocket },
];

export type NavChild = { title: string; url: string };

export type NavItem = {
  title: string;
  url?: string;
  icon?: Icon;
  badge?: string;
  items?: NavChild[];
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const navGroups: NavGroup[] = [
  {
    label: "پلتفرم آموزشی شیش",
    items: [
      { title: "داشبورد شیش", url: "/dashboard", icon: IconLayoutDashboard },
      { title: "کاتالوگ ۶۰ درس", url: "/lessons", icon: IconBook2, badge: "60" },
      { title: "آمار و تحلیل (نمونه)", url: "/dashboard/analytics", icon: IconChartBar },
    ],
  },
  {
    label: "کاربران و پشتیبانی (نمونه UI)",
    items: [
      { title: "زبان‌آموزان", url: "/customers", icon: IconUsers },
      { title: "گزارش‌ها و پشتیبانی", url: "/support", icon: IconLifebuoy },
      { title: "نقش‌ها و دسترسی‌ها", url: "/roles", icon: IconShieldLock },
    ],
  },
  {
    label: "فروش و اشتراک (نمونه UI)",
    items: [
      { title: "سفارش‌ها و خرید دوره", url: "/orders", icon: IconShoppingCart },
      { title: "فاکتورها", url: "/invoices", icon: IconFileInvoice },
      { title: "تعرفه دوره", url: "/pricing", icon: IconTag },
    ],
  },
  {
    label: "حساب و احراز هویت",
    items: [
      { title: "پروفایل کاربری", url: "/profile", icon: IconUserCircle },
      { title: "تنظیمات پنل", url: "/settings", icon: IconSettings },
      { title: "اعلان‌ها", url: "/notifications", icon: IconBell },
      {
        title: "احراز هویت شیش",
        icon: IconLockAccess,
        items: [
          { title: "ورود با موبایل / رمز", url: "/login" },
          { title: "تأیید کد ۴ رقمی OTP", url: "/verify-otp" },
          { title: "فراموشی رمز عبور", url: "/forgot-password" },
          { title: "تغییر رمز عبور", url: "/reset-password" },
        ],
      },
    ],
  },
];
