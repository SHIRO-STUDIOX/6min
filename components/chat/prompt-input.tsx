"use client";

/**
 * Adapted equivalent of the shadcn/ui Chat & AI Elements `prompt-input` pattern (MIT).
 * Auto-growing textarea, IME-safe Enter submit, Shift+Enter newline, extension slots,
 * mobile safe-area inset, and HeroUI v3 Button submit/stop control.
 */

import type {
  ChangeEvent,
  ComponentPropsWithRef,
  FormEvent,
  KeyboardEvent,
  ReactNode,
} from "react";
import type { ChatComposerStatus, ChatTextDir } from "./chat-types";

import { Button, TextArea } from "@heroui/react";
import { ArrowUp, Loader2, Square } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";

import { cn } from "./cn";

export interface PromptInputProps extends Omit<
  ComponentPropsWithRef<"form">,
  "onSubmit"
> {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: (value: string) => void;
  onStop?: () => void;
  status?: ChatComposerStatus;
  placeholder?: string;
  dir?: ChatTextDir;
  lang?: string;
  headerSlot?: ReactNode;
  leadingActions?: ReactNode;
  trailingActions?: ReactNode;
  maxHeightPx?: number;
  ariaLabel?: string;
  submitAriaLabel?: string;
  stopAriaLabel?: string;
}

export function PromptInput({
  value,
  onValueChange,
  onSubmit,
  onStop,
  status = "ready",
  placeholder = "پیام خود را بنویسید...",
  dir = "auto",
  lang,
  headerSlot,
  leadingActions,
  trailingActions,
  maxHeightPx = 144,
  ariaLabel = "ورودی پیام",
  submitAriaLabel = "ارسال پیام",
  stopAriaLabel = "توقف تولید پاسخ",
  className,
  ...props
}: PromptInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const isDisabled = status === "disabled";
  const isBusy = status === "submitting" || status === "streaming";
  const canSubmit = !isDisabled && !isBusy && value.trim().length > 0;

  const resize = useCallback(() => {
    const el = textareaRef.current;

    if (!el) return;

    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, maxHeightPx)}px`;
  }, [maxHeightPx]);

  useEffect(() => {
    resize();
  }, [value, resize]);

  const handleSubmit = useCallback(() => {
    if (!canSubmit) return;

    onSubmit(value.trim());
  }, [canSubmit, onSubmit, value]);

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleSubmit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const native = event.nativeEvent as globalThis.KeyboardEvent & {
      keyCode?: number;
    };

    if (native.isComposing || native.keyCode === 229) return;

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    onValueChange(event.target.value);
  };

  return (
    <form
      className={cn(
        "flex w-full min-w-0 flex-col gap-2 rounded-3xl border border-separator/80 bg-surface p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]",
        isDisabled && "opacity-65",
        className,
      )}
      data-chat-prompt-input={status}
      data-no-drag=""
      onSubmit={handleFormSubmit}
      {...props}
    >
      {headerSlot && (
        <div
          className="flex min-w-0 flex-wrap items-center gap-1.5 border-b border-separator/60 px-1 pb-2"
          data-chat-prompt-header=""
          data-no-drag=""
        >
          {headerSlot}
        </div>
      )}

      <PromptInputTextarea
        ref={textareaRef}
        aria-label={ariaLabel}
        dir={dir}
        disabled={isDisabled}
        lang={lang}
        maxHeightPx={maxHeightPx}
        placeholder={placeholder}
        style={dir === "ltr" ? { fontFeatureSettings: "normal" } : undefined}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
      />

      <PromptInputToolbar>
        <PromptInputActions>{leadingActions}</PromptInputActions>

        <PromptInputActions className="justify-end">
          {trailingActions}

          {status === "streaming" && onStop ? (
            <Button
              isIconOnly
              aria-label={stopAriaLabel}
              className="min-h-11 min-w-11 rounded-full"
              data-no-drag=""
              size="sm"
              type="button"
              variant="danger-soft"
              onPress={onStop}
            >
              <Square aria-hidden="true" className="size-4 fill-current" />
            </Button>
          ) : (
            <Button
              isIconOnly
              aria-label={submitAriaLabel}
              className="min-h-11 min-w-11 rounded-full"
              data-no-drag=""
              isDisabled={!canSubmit}
              size="sm"
              type="submit"
              variant="primary"
            >
              {status === "submitting" ? (
                <Loader2
                  aria-hidden="true"
                  className="size-4 motion-safe:animate-spin"
                />
              ) : (
                <ArrowUp aria-hidden="true" className="size-4" />
              )}
            </Button>
          )}
        </PromptInputActions>
      </PromptInputToolbar>
    </form>
  );
}

export interface PromptInputTextareaProps extends ComponentPropsWithRef<"textarea"> {
  maxHeightPx?: number;
}

export function PromptInputTextarea({
  className,
  maxHeightPx = 144,
  style,
  ...props
}: PromptInputTextareaProps) {
  return (
    <TextArea
      className={cn(
        "min-h-[44px] w-full resize-none overflow-y-auto border-0 bg-transparent px-2.5 py-2 text-sm leading-relaxed text-foreground shadow-none placeholder:text-muted focus:outline-none disabled:cursor-not-allowed",
        className,
      )}
      data-chat-prompt-textarea=""
      data-no-drag=""
      rows={1}
      style={{ maxHeight: maxHeightPx, ...style }}
      {...props}
    />
  );
}

export interface PromptInputToolbarProps extends ComponentPropsWithRef<"div"> {
  children: ReactNode;
}

export function PromptInputToolbar({
  className,
  children,
  ...props
}: PromptInputToolbarProps) {
  return (
    <div
      className={cn(
        "flex w-full min-w-0 items-center justify-between gap-2",
        className,
      )}
      data-chat-prompt-toolbar=""
      data-no-drag=""
      {...props}
    >
      {children}
    </div>
  );
}

export interface PromptInputActionsProps extends ComponentPropsWithRef<"div"> {
  children: ReactNode;
}

export function PromptInputActions({
  className,
  children,
  ...props
}: PromptInputActionsProps) {
  return (
    <div
      className={cn("flex min-w-0 items-center gap-1.5", className)}
      data-chat-prompt-actions=""
      data-no-drag=""
      {...props}
    >
      {children}
    </div>
  );
}
