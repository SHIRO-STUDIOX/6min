"use client";

import { Button, type ButtonProps } from "@heroui/react";

export type CapsuleButtonTone = "accent" | "danger" | "solid" | "surface" | "glass";
export type CapsuleButtonSize = "sm" | "md" | "lg";

export interface CapsuleButtonProps extends Omit<ButtonProps, "size"> {
  tone?: CapsuleButtonTone;
  size?: CapsuleButtonSize;
}

/**
 * CapsuleButton — reusable pill-shaped button wrapping HeroUI v3 Button.
 * Styled via `styles/capsule-button.css` so it can be shared consistently
 * across onboarding, lessons, and future screens.
 */
export function CapsuleButton({
  className,
  size = "md",
  tone = "accent",
  variant = "primary",
  ...buttonProps
}: CapsuleButtonProps) {
  const mergedClass =
    typeof className === "function"
      ? (values: Parameters<typeof className>[0]) =>
          `capsule-button ${className(values)}`.trim()
      : `capsule-button ${className ?? ""}`.trim();

  return (
    <Button
      {...buttonProps}
      className={mergedClass}
      data-size={size}
      data-tone={tone}
      size={size}
      variant={variant}
    />
  );
}
