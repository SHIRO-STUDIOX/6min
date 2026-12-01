"use client";

import React, { useState } from "react";
import {
  Button,
  TextField,
  InputGroup,
  Label,
  FieldError,
  Link,
  Spinner,
} from "@heroui/react";
import { Phone, ShieldCheck } from "lucide-react";

export interface PhoneLoginProps {
  title?: string;
  description?: string;
  buttonText?: string;
  phonePlaceholder?: string;
  defaultValue?: string;
  isLoading?: boolean;
  isInvalid?: boolean;
  errorMessage?: string;
  showTerms?: boolean;
  onSubmit?: (phone: string) => void;
  onPhoneChange?: (phone: string) => void;
}

// تبدیل ارقام انگلیسی به فارسی
export function toPersianDigits(str: string): string {
  const farsiDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return str.replace(/[0-9]/g, (w) => farsiDigits[+w]);
}

// تبدیل ارقام فارسی یا عربی به انگلیسی برای پردازش
export function toEnglishDigits(str: string): string {
  return str
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}

export function AuthTerms() {
  return (
    <p className="text-center text-xs text-muted leading-relaxed">
      با ورود یا ثبت‌نام،{" "}
      <Link href="#" className="text-xs">
        قوانین و مقررات
      </Link>{" "}
      و{" "}
      <Link href="#" className="text-xs">
        حریم خصوصی
      </Link>{" "}
      شیش را می‌پذیرید.
    </p>
  );
}

export function PhoneLogin({
  title = "خوش برگشتی !",
  description = "بیا سفر کنیم به دنیای شیش، یادگیری با حس خوب!",
  buttonText = "دریافت کد تأیید",
  phonePlaceholder = "۰۹۱۲۳۴۵۶۷۸۹",
  defaultValue = "",
  isLoading = false,
  isInvalid = false,
  errorMessage = "شماره موبایل وارد شده معتبر نمی‌باشد (مثال: ۰۹۱۲۳۴۵۶۷۸۹)",
  showTerms = true,
  onSubmit,
  onPhoneChange,
}: PhoneLoginProps) {
  const [phoneNumber, setPhoneNumber] = useState<string>(defaultValue);
  const [touched, setTouched] = useState<boolean>(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const englishVal = toEnglishDigits(rawVal).replace(/\D/g, "");
    // حداکثر ۱۱ رقم برای شماره‌های موبایل ایران
    const limitedVal = englishVal.slice(0, 11);
    setPhoneNumber(limitedVal);
    if (!touched) setTouched(true);
    if (onPhoneChange) onPhoneChange(limitedVal);
  };

  const isPhoneValid =
    phoneNumber.length === 11 && phoneNumber.startsWith("09");

  const hasError = isInvalid || (touched && phoneNumber.length > 0 && !isPhoneValid);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (isPhoneValid && onSubmit) {
      onSubmit(phoneNumber);
    }
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {/* ۱. عنوان برند سیکسمین */}
      <div className="flex flex-col items-center gap-1.5 text-center">
        <h1 className="text-xl font-semibold text-foreground">{title}</h1>
        <p className="text-sm text-muted leading-relaxed">{description}</p>
      </div>

      {/* ۲. فرم ورودی شماره موبایل با HeroUI v3 Compound Components */}
      <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
        <TextField name="phone" isInvalid={hasError} fullWidth>
          <Label>شماره موبایل</Label>

          <InputGroup variant="secondary" fullWidth>
            {/* پیشوند: آیکون گوشی و کد کشور */}
            <InputGroup.Prefix className="gap-1.5 text-muted">
              <Phone className="size-4" />
              <span className="text-xs font-medium font-tabular" dir="ltr">
                +۹۸
              </span>
            </InputGroup.Prefix>

            {/* ورودی شماره تلفن */}
            <InputGroup.Input
              id="phone-input"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder={phonePlaceholder}
              value={toPersianDigits(phoneNumber)}
              onChange={handleInputChange}
              onBlur={() => setTouched(true)}
              className="text-center font-tabular"
              dir="ltr"
            />

            {/* پسوند: نشانگر وضعیت اعتبارسنجی */}
            <InputGroup.Suffix>
              {isPhoneValid && (
                <ShieldCheck className="size-4 text-success" />
              )}
            </InputGroup.Suffix>
          </InputGroup>

          {/* پیام خطای استاندارد با FieldError */}
          <FieldError>{errorMessage}</FieldError>
        </TextField>

        {/* ۳. دکمه ورود با isPending رسمی */}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          isPending={isLoading}
          isDisabled={touched && !isPhoneValid}
        >
          {({ isPending }) => (
            <>
              {isPending && <Spinner size="sm" color="current" />}
              <span>{isPending ? "در حال ارسال کد..." : buttonText}</span>
            </>
          )}
        </Button>
      </form>

      {/* ۴. متن قوانین و حریم خصوصی با HeroUI Link */}
      {showTerms && <AuthTerms />}
    </div>
  );
}
