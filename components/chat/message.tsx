"use client";

/**
 * Adapted equivalent of the shadcn/ui Chat `message` pattern (MIT).
 * Logical RTL-first alignment (`start` = assistant/right, `end` = user/left)
 * and HeroUI v3 Avatar reuse.
 */

import type { ComponentPropsWithRef, ReactNode } from "react";
import type { ChatAlign, ChatTextDir } from "./chat-types";

import { Avatar } from "@heroui/react";

import { cn } from "./cn";

export interface MessageProps extends ComponentPropsWithRef<"article"> {
  align?: ChatAlign;
  children: ReactNode;
}

export function Message({
  align = "start",
  className,
  children,
  ...props
}: MessageProps) {
  return (
    <article
      className={cn(
        "flex w-full min-w-0 items-end gap-2",
        align === "start"
          ? "flex-row justify-start"
          : "flex-row-reverse justify-start",
        className,
      )}
      data-chat-align={align}
      data-chat-message=""
      {...props}
    >
      {children}
    </article>
  );
}

export interface MessageGroupProps extends ComponentPropsWithRef<"div"> {
  align?: ChatAlign;
  avatar?: ReactNode;
  avatarPosition?: "first" | "last";
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

export function MessageGroup({
  align = "start",
  avatar,
  avatarPosition = "last",
  header,
  footer,
  className,
  children,
  ...props
}: MessageGroupProps) {
  return (
    <div
      className={cn(
        "flex w-full min-w-0 gap-2",
        align === "start" ? "flex-row" : "flex-row-reverse",
        avatarPosition === "first" ? "items-start" : "items-end",
        className,
      )}
      data-chat-align={align}
      data-chat-message-group=""
      {...props}
    >
      {avatar && <div className="shrink-0">{avatar}</div>}
      <div
        className={cn(
          "flex min-w-0 max-w-[88%] flex-col gap-1.5 sm:max-w-[78%]",
          align === "start" ? "items-start" : "items-end",
        )}
      >
        {header}
        {children}
        {footer}
      </div>
    </div>
  );
}

export interface MessageAvatarProps {
  src?: string;
  alt: string;
  fallback: ReactNode;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function MessageAvatar({
  src,
  alt,
  fallback,
  size = "sm",
  className,
}: MessageAvatarProps) {
  return (
    <Avatar
      className={cn(
        "shrink-0 border border-separator/70 bg-surface-secondary",
        className,
      )}
      size={size}
    >
      {src ? <Avatar.Image alt={alt} src={src} /> : null}
      <Avatar.Fallback className="text-xs font-bold text-foreground">
        {fallback}
      </Avatar.Fallback>
    </Avatar>
  );
}

export interface MessageHeaderProps extends ComponentPropsWithRef<"div"> {
  children: ReactNode;
}

export function MessageHeader({
  className,
  children,
  ...props
}: MessageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-1.5 px-1 text-[11px] font-medium text-muted",
        className,
      )}
      data-chat-message-header=""
      {...props}
    >
      {children}
    </div>
  );
}

export interface MessageFooterProps extends ComponentPropsWithRef<"div"> {
  children: ReactNode;
}

export function MessageFooter({
  className,
  children,
  ...props
}: MessageFooterProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-1.5 px-1 text-[11px] text-muted",
        className,
      )}
      data-chat-message-footer=""
      {...props}
    >
      {children}
    </div>
  );
}

export interface MessageContentProps extends ComponentPropsWithRef<"div"> {
  dir?: ChatTextDir;
  lang?: string;
  children: ReactNode;
}

export function MessageContent({
  dir,
  lang,
  className,
  style,
  children,
  ...props
}: MessageContentProps) {
  const isLtr = dir === "ltr";

  return (
    <div
      className={cn(
        "min-w-0 max-w-full break-words leading-relaxed",
        isLtr ? "text-left" : "text-start",
        className,
      )}
      data-chat-message-content=""
      dir={dir}
      lang={lang}
      style={isLtr ? { fontFeatureSettings: "normal", ...style } : style}
      {...props}
    >
      {children}
    </div>
  );
}
