"use client";

import React from "react";
import { Button } from "@heroui/react";
import { BookOpen, Map, User } from "lucide-react";

export type DockRouteId = "path" | "classroom" | "profile";

export interface BottomDockProps {
  selected: DockRouteId;
  classroomHref?: string;
  hidden?: boolean;
  keyboard?: boolean;
  focus?: boolean;
  isDisabled?: boolean;
  onNavigate: (path: string) => void;
}

/**
 * Floating pill navigation dock with borderless 6px-padded container.
 * Uses pure CSS transitions (zero runtime motion library).
 */
export function BottomDock({
  selected,
  classroomHref = "/classroom",
  hidden = false,
  keyboard = false,
  focus = false,
  isDisabled = false,
  onNavigate,
}: BottomDockProps) {
  const items = [
    { id: "path" as const, label: "نقشه", icon: Map, path: "/path" },
    {
      id: "classroom" as const,
      label: "کلاس درس",
      icon: BookOpen,
      path: classroomHref,
    },
    { id: "profile" as const, label: "پروفایل", icon: User, path: "/profile" },
  ];

  const suppressed = hidden || keyboard;

  return (
    <nav
      aria-label="ناوبری اصلی"
      dir="ltr"
      className={`fixed bottom-4 inset-x-0 mx-auto w-fit z-40 motion-safe:transition-transform ${
        suppressed ? "translate-y-32 pointer-events-none" : "translate-y-0"
      } ${focus ? "opacity-70 focus-within:opacity-100" : ""}`}
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-surface/80 backdrop-blur-xl">
        {items.map((item) => {
          const isActive = selected === item.id;
          const Icon = item.icon;

          return (
            <div
              key={item.id}
              title={!isActive ? item.label : undefined}
              className="relative inline-flex"
            >
              <Button
                aria-current={isActive ? "page" : undefined}
                aria-label={item.label}
                isIconOnly={!isActive}
                isDisabled={isDisabled || suppressed}
                variant={isActive ? "primary" : "secondary"}
                onPress={() => onNavigate(item.path)}
                className={
                  isActive
                    ? "relative h-10 md:h-9 px-3.5 rounded-full bg-accent text-accent-foreground shadow-none overflow-hidden transition-all duration-200 ease-out"
                    : "relative size-10 md:size-9 min-w-0 p-0 rounded-full bg-surface-secondary/65 hover:bg-surface-secondary text-muted hover:text-foreground shadow-none transition-all duration-200 ease-out"
                }
              >
                <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  {isActive && (
                    <span
                      dir="rtl"
                      className="shish-dock-label-in overflow-hidden whitespace-nowrap text-xs font-bold leading-none"
                    >
                      {item.label}
                    </span>
                  )}
                </span>
              </Button>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
