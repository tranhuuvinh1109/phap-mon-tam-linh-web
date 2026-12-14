"use client";

import { CheckCircle2 } from "lucide-react";
import React from "react";

import type { NgoiNhaNhoGroupItem } from "@/api/post/post.type";

const UNASSIGNED_TAB_KEY = "__unassigned__";

export function getGroupTabKey(group: NgoiNhaNhoGroupItem): string {
  return group.groupId ?? UNASSIGNED_TAB_KEY;
}

export interface NgoiNhaNhoGroupTabsProps {
  groups: NgoiNhaNhoGroupItem[];
  activeTabKey: string | null;
  onSelectGroup: (group: NgoiNhaNhoGroupItem) => void;
}

export const NgoiNhaNhoGroupTabs: React.FC<NgoiNhaNhoGroupTabsProps> = ({
  groups,
  activeTabKey,
  onSelectGroup,
}) => {
  if (groups.length === 0) return null;

  const tabGridClass =
    groups.length <= 1
      ? "grid-cols-1"
      : groups.length === 2
        ? "grid-cols-2"
        : "grid-cols-2 lg:grid-cols-3";

  return (
    <div
      role="tablist"
      aria-label="Nhóm bài viết Ngôi Nhà Nhỏ"
      className={`mx-auto w-full sm:w-[70%] grid ${tabGridClass} gap-1.5 sm:gap-2 rounded-2xl border border-[#EDE3D2] bg-white/95 p-1.5 shadow-xs`}
    >
      {groups.map((group) => {
        const key = getGroupTabKey(group);
        const isActive = key === activeTabKey;

        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectGroup(group)}
            className={`relative flex min-w-0 items-center justify-center gap-1.5 sm:gap-2 rounded-xl pl-8 pr-2.5 py-2.5 sm:pl-10 sm:pr-4 sm:py-3 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${isActive
                ? "bg-gradient-to-r from-amber-700 to-amber-800 text-white shadow-sm"
                : "bg-transparent text-neutral-700 hover:bg-amber-50/90 hover:text-amber-900"
              }`}
          >
            <CheckCircle2
              aria-hidden={!isActive}
              className={`pointer-events-none absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-amber-200 transition-opacity duration-150 ${isActive ? "opacity-100" : "opacity-0"
                }`}
            />
            <span className="text-center leading-snug break-words">
              {group.groupName}
            </span>
          </button>
        );
      })}
    </div>
  );
};
