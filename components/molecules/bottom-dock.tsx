"use client";

import React from "react";
import { Button } from "@heroui/react";
import { BookOpen, Map, User } from "lucide-react";
import { LayoutGroup, m } from "motion/react";
import { MORPH_SPRINGS, MorphBoundary } from "../motion/morph-system";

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
 * Active destination morphs into an expanded capsule (icon + label), while
 * inactive destinations stay compact circular icon buttons.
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
    <MorphBoundary>
      <nav
        aria-label="ناوبری اصلی"
        dir="ltr"
        className={`fixed bottom-4 inset-x-0 mx-auto w-fit z-40 motion-safe:transition-transform ${
          suppressed ? "translate-y-32 pointer-events-none" : "translate-y-0"
        } ${focus ? "opacity-70 focus-within:opacity-100" : ""}`}
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      >
        <LayoutGroup id="bottom-dock">
          <m.div
            layout
            transition={MORPH_SPRINGS.fluid}
            className="flex items-center gap-1.5 p-[6px] rounded-full bg-surface/80 backdrop-blur-xl"
          >
            {items.map((item) => {
              const isActive = selected === item.id;
              const Icon = item.icon;

              return (
                <m.div
                  key={item.id}
                  layout
                  transition={MORPH_SPRINGS.fluid}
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
                        ? "relative h-10 md:h-9 px-3.5 rounded-full !bg-transparent shadow-none overflow-hidden"
                        : "relative size-10 md:size-9 min-w-0 p-0 rounded-full bg-surface-secondary/65 hover:bg-surface-secondary text-muted hover:text-foreground shadow-none"
                    }
                  >
                    {isActive && (
                      <m.span
                        layoutId="bottom-dock-active-pill"
                        transition={MORPH_SPRINGS.fluid}
                        className="absolute inset-0 rounded-full bg-accent pointer-events-none"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      {isActive && (
                        <m.span
                          dir="rtl"
                          initial={{ opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: "auto" }}
                          transition={{
                            duration: 0.2,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="overflow-hidden whitespace-nowrap text-xs font-bold leading-none"
                        >
                          {item.label}
                        </m.span>
                      )}
                    </span>
                  </Button>
                </m.div>
              );
            })}
          </m.div>
        </LayoutGroup>
      </nav>
    </MorphBoundary>
  );
}
