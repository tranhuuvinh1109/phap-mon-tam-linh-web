"use client";

import React from "react";
import { Ban, Flame } from "lucide-react";
import { cn } from "@/lib/utils";

export const formatMidnightIncenseText = (allowMidnightIncense?: boolean | null): string | null => {
  if (typeof allowMidnightIncense !== "boolean") {
    return null;
  }
  return allowMidnightIncense
    ? "Được phép Thắp đầu hương lúc 0 giờ"
    : "Không được phép Thắp đầu hương lúc 0 giờ";
};

export interface MidnightIncenseBadgeProps {
  allowMidnightIncense?: boolean | null;
  variant?: "modal" | "widget";
  className?: string;
}

export const MidnightIncenseBadge: React.FC<MidnightIncenseBadgeProps> = ({
  allowMidnightIncense,
  variant = "modal",
  className,
}) => {
  if (typeof allowMidnightIncense !== "boolean") {
    return null;
  }

  const isAllowed = allowMidnightIncense;
  const statusLabel = isAllowed ? "Được phép" : "Không được phép";
  const Icon = isAllowed ? Flame : Ban;

  if (variant === "widget") {
    return (
      <div
        className={cn(
          "flex items-center gap-1.5 text-[9.5px] leading-snug lg:text-[10px]",
          className
        )}
      >
        <Icon
          className={cn(
            "mt-0.5 h-2.5 w-2.5 shrink-0",
            isAllowed ? "text-emerald-600" : "text-red-600"
          )}
        />
        <span className="font-semibold text-amber-900/90">Thắp đầu hương lúc 0 giờ: </span>

        <div className="min-w-0 flex-1 text-neutral-800">
          <span
            className={cn(
              "mr-1 inline-block rounded border px-1.5 py-0.5 text-[9px] leading-none font-bold lg:text-[9.5px]",
              isAllowed
                ? "border-emerald-300 bg-emerald-100 text-emerald-800"
                : "border-red-300 bg-red-100 text-red-700"
            )}
          >
            {statusLabel}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-amber-200/80 bg-white/85 px-3 py-2">
      <span className="block text-[10px] font-semibold tracking-wide text-amber-800 uppercase">
        Thắp đầu hương lúc 0 giờ
      </span>
      <div className="mt-0.5 flex items-center gap-2 text-xs font-medium text-neutral-900">
        <Icon className={cn("h-4 w-4 shrink-0", isAllowed ? "text-emerald-600" : "text-red-600")} />
        <span
          className={cn(
            "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold shadow-2xs",
            isAllowed
              ? "border-emerald-300 bg-emerald-100 text-emerald-800"
              : "border-red-300 bg-red-100 text-red-700"
          )}
        >
          {statusLabel}
        </span>
      </div>
    </div>
  );
};
