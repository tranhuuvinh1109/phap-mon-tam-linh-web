"use client";

import { BookOpen, ChevronRight, Headphones, Play, Volume2 } from "lucide-react";
import Link from "next/link";
import React, { useMemo } from "react";

import type { CategoryChapterGroupType } from "@/api/post/post.type";

export interface BachThoaiSectionProps {
  className?: string;
  groups?: CategoryChapterGroupType[];
  isLoading?: boolean;
}

const WAVEFORM_BARS = ["h-2", "h-3.5", "h-2.5", "h-4.5", "h-3", "h-4", "h-2"];

export const BachThoaiSection: React.FC<BachThoaiSectionProps> = ({
  className = "",
  groups = [],
  isLoading = false,
}) => {
  const validGroups = useMemo(() => {
    return groups.filter((group) => group.data && group.data.length > 0);
  }, [groups]);

  // If loading finished and no Bach Thoai groups exist, hide the section
  if (!isLoading && validGroups.length === 0) {
    return null;
  }

  return (
    <section className={`space-y-3.5 sm:space-y-4 ${className}`}>
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-200/60 bg-amber-100/90 text-amber-800 shadow-2xs sm:h-10 sm:w-10 sm:rounded-2xl">
            <BookOpen className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-neutral-900 sm:text-lg">
                Bạch thoại Phật pháp
              </h3>
              <span className="hidden items-center gap-1 rounded-full border border-amber-200/60 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 sm:text-[11px] md:inline-flex">
                <Volume2 className="h-3 w-3" />
                Pháp âm mới
              </span>
            </div>
            <p className="hidden text-xs text-neutral-500 sm:block">
              Lời dạy giản dị, thấu triệt nhân quả và soi sáng tâm bồ đề
            </p>
          </div>
        </div>

        {/* View All Link */}
        <Link
          href="/bach-thoai-phat-phap"
          className="group flex items-center gap-1 text-xs font-semibold text-amber-800 transition hover:text-amber-900 sm:text-sm"
        >
          <span>Xem tất cả</span>
          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div
              key={idx}
              className="flex animate-pulse items-center justify-between gap-4 rounded-2xl border border-amber-200/60 bg-white/85 p-4 sm:p-5"
            >
              <div className="flex flex-1 items-center gap-3.5">
                <div className="h-14 w-14 shrink-0 rounded-2xl bg-amber-100/80 sm:h-16 sm:w-16" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-3 w-20 rounded-full bg-amber-100/80" />
                  <div className="h-4 w-4/5 rounded bg-amber-100/90" />
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-20 rounded-full bg-amber-200/70" />
                    <div className="h-3.5 w-24 rounded bg-amber-100/70" />
                  </div>
                </div>
              </div>
              <div className="h-10 w-10 shrink-0 rounded-full bg-amber-200/70" />
            </div>
          ))}
        </div>
      ) : (
        /* Audio Collection Tab Cards */
        <div className="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-2">
          {validGroups.map((group) => {
            const bookCount = group.data.length;

            return (
              <Link
                key={group.categoryId}
                href={`/bach-thoai-phat-phap?category=${encodeURIComponent(group.categorySlug)}`}
                className="group relative flex items-center justify-between gap-3.5 overflow-hidden rounded-2xl border border-amber-200/80 bg-gradient-to-br from-[#FFFDF7] via-[#FFF8E7] to-[#FEF3C7]/50 p-4 shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md hover:shadow-amber-900/10 sm:gap-4 sm:p-5"
              >
                {/* Decorative soft glow */}
                <div className="pointer-events-none absolute -top-8 -right-8 h-28 w-28 rounded-full bg-amber-200/30 blur-2xl transition-opacity duration-300 group-hover:bg-amber-300/40" />

                <div className="relative z-10 flex min-w-0 flex-1 items-center gap-3.5 sm:gap-4">
                  {/* Audio Artwork / Disc-inspired Cover */}
                  <div className="relative h-15 w-15 shrink-0 overflow-hidden rounded-2xl border border-amber-300/70 bg-amber-100 shadow-sm transition-transform duration-300 group-hover:scale-105 sm:h-17 sm:w-17">
                    <img
                      src="/images/bach-thoai-phat-phap.png"
                      alt={group.category}
                      className="h-full w-full object-cover object-right"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-amber-950/60 via-amber-950/15 to-transparent" />
                    {/* Mini Equalizer Bars on Cover */}
                    <div
                      aria-hidden="true"
                      className="absolute bottom-1.5 left-1/2 flex -translate-x-1/2 items-end gap-0.5"
                    >
                      <span className="h-2 w-0.5 rounded-full bg-amber-200 transition-all duration-300 group-hover:h-3" />
                      <span className="h-3.5 w-0.5 rounded-full bg-white transition-all duration-300 group-hover:h-2" />
                      <span className="h-2.5 w-0.5 rounded-full bg-amber-200 transition-all duration-300 group-hover:h-4" />
                      <span className="h-3 w-0.5 rounded-full bg-white transition-all duration-300 group-hover:h-2.5" />
                    </div>
                  </div>

                  {/* Audio Info */}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-200/80 bg-amber-100/90 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-amber-800 uppercase">
                        <Headphones className="h-2.5 w-2.5" />
                        Audio
                      </span>

                      {/* Subtle Waveform Accent */}
                      <div
                        aria-hidden="true"
                        className="hidden items-end gap-0.5 opacity-60 transition-opacity group-hover:opacity-100 sm:flex"
                      >
                        {WAVEFORM_BARS.map((heightClass, i) => (
                          <span
                            key={i}
                            className={`w-0.5 rounded-full bg-amber-600/70 ${heightClass}`}
                          />
                        ))}
                      </div>
                    </div>

                    <h4 className="line-clamp-2 font-serif text-sm leading-snug font-bold text-amber-950 transition-colors group-hover:text-amber-800 sm:text-base">
                      {group.category}
                    </h4>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span className="inline-flex items-center rounded-full bg-gradient-to-r from-amber-700 to-amber-800 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-2xs sm:text-xs">
                        {bookCount} quyển
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-900/75">
                        <Volume2 className="h-3.5 w-3.5 text-amber-700" />
                        {group.total} file nghe
                      </span>
                    </div>
                  </div>
                </div>

                {/* Play Button CTA */}
                <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-amber-400/50 bg-gradient-to-br from-amber-600 to-amber-800 text-white shadow-md shadow-amber-900/20 transition-all duration-300 group-hover:scale-110 group-hover:from-amber-500 group-hover:to-amber-700 sm:h-11 sm:w-11">
                  <Play className="ml-0.5 h-4 w-4 fill-white sm:h-4.5 sm:w-4.5" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
};
