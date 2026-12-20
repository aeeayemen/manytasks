"use client";

import { useCallback, useEffect, useState } from "react";
import { usePreferences } from "@/context/PreferencesContext";

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function OnboardingTour() {
  const { tourOpen, closeTour, t } = usePreferences();
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);

  const steps = t.tour.steps;
  const currentStep = steps[stepIndex];

  const updateRect = useCallback(() => {
    if (!tourOpen || !currentStep) return;
    const el = document.querySelector(
      `[data-tour="${currentStep.target}"]`
    ) as HTMLElement | null;

    if (!el) {
      setTargetRect(null);
      return;
    }

    el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    const rect = el.getBoundingClientRect();
    setTargetRect({
      top: Math.max(8, rect.top - 6),
      left: Math.max(8, rect.left - 6),
      width: rect.width + 12,
      height: rect.height + 12,
    });
  }, [currentStep, tourOpen]);

  useEffect(() => {
    if (!tourOpen) return;
    queueMicrotask(() => setStepIndex(0));
  }, [tourOpen]);

  useEffect(() => {
    if (!tourOpen) return;
    const t1 = setTimeout(updateRect, 120);
    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, true);
    return () => {
      clearTimeout(t1);
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect, true);
    };
  }, [tourOpen, stepIndex, updateRect]);

  if (!tourOpen || !currentStep) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  // Position tooltip card below target if space, otherwise above or centered
  const viewportHeight =
    typeof window !== "undefined" ? window.innerHeight : 800;
  const cardTop = targetRect
    ? targetRect.top + targetRect.height + 180 < viewportHeight
      ? targetRect.top + targetRect.height + 14
      : Math.max(16, targetRect.top - 190)
    : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[70] pointer-events-auto"
    >
      {/* Backdrop or Spotlight */}
      {targetRect ? (
        <div
          className="fixed rounded-xl ring-2 ring-[#2563EB] transition-all duration-300 pointer-events-none"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.65)",
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-[#0F172A]/65" />
      )}

      {/* Floating Tour Card */}
      <div
        className="fixed left-1/2 -translate-x-1/2 w-[calc(100vw-2rem)] max-w-md bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl shadow-[0_20px_50px_rgba(15,23,42,0.28)] p-5 space-y-4 transition-all duration-300"
        style={{
          top: cardTop !== undefined ? `${cardTop}px` : "50%",
          transform:
            cardTop !== undefined
              ? "translateX(-50%)"
              : "translate(-50%, -50%)",
        }}
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB]">
            {t.tour.stepOf
              .replace("{{current}}", String(stepIndex + 1))
              .replace("{{total}}", String(steps.length))}
          </span>

          <button
            type="button"
            onClick={closeTour}
            className="text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
          >
            {t.tour.skip}
          </button>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-[#0F172A]">
            {currentStep.title}
          </h3>
          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
            {currentStep.description}
          </p>
        </div>

        <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            {t.tour.prev}
          </button>

          <div className="flex items-center gap-1">
            {steps.map((s, idx) => (
              <span
                key={s.target}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIndex ? "w-4 bg-[#2563EB]" : "w-1.5 bg-[#CBD5E1]"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              if (isLast) {
                closeTour();
              } else {
                setStepIndex((i) => Math.min(steps.length - 1, i + 1));
              }
            }}
            className="px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold cursor-pointer"
          >
            {isLast ? t.tour.finish : t.tour.next}
          </button>
        </div>
      </div>
    </div>
  );
}
