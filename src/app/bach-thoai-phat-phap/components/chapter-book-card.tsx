"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import React from "react";

import type { ChapterSummaryItemType } from "@/api/post/post.type";

export interface ChapterBookCardProps {
  chapterItem: ChapterSummaryItemType;
  categoryName?: string;
  isSelected?: boolean;
  onSelect: (chapterNumber: number) => void;
  onPlay?: (chapterNumber: number) => void;
}

export const CHAPTER_COVER_IMAGE = "/images/bach-thoai-phat-phap-bg-quyen-widget.png";

/**
 * Truncates long category names in the middle with ellipsis while keeping
 * both the leading series name and trailing volume info (e.g. `(Bộ 2 quyển)`).
 */
export function truncateMiddle(
  text: string,
  maxLength = 38,
  headLength = 20,
  tailLength = 12
): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) {
    return trimmed;
  }
  const head = trimmed.slice(0, headLength).trimEnd();
  const tail = trimmed.slice(-tailLength).trimStart();
  return `${head} ... ${tail}`;
}

/**
 * Returns the illustration for the book cover based on chapter number
 */
export function getBookCoverImage(_chapter?: number): string {
  return CHAPTER_COVER_IMAGE;
}

export const ChapterBookCard: React.FC<ChapterBookCardProps> = ({
  chapterItem,
  categoryName,
  isSelected = false,
  onSelect,
  onPlay,
}) => {
  const chapter = chapterItem.chapter;
  const coverImage = getBookCoverImage(chapter);
  const displayTitle = chapterItem.chapterTitle || `QUYỂN ${chapter}`;
  const displayCategoryName = categoryName || "Bạch Thoại Phật Pháp";
  const coverCategoryName = truncateMiddle(displayCategoryName);

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onPlay) {
      onPlay(chapter);
    } else {
      onSelect(chapter);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(chapter)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(chapter);
        }
      }}
      className={`group relative flex cursor-pointer flex-col justify-start rounded-2xl p-2 text-left transition-all duration-300 outline-none sm:p-2.5 ${isSelected
        ? "border-2 border-amber-400 bg-amber-50/80 shadow-md ring-2 shadow-amber-300/30 ring-yellow-300/50"
        : "border border-transparent hover:border-amber-300/80 hover:bg-yellow-50/60 hover:shadow-sm hover:shadow-amber-200/40"
        }`}
    >
      {/* 3D Hardcover Book Container */}
      <div className="relative flex aspect-[3/4.1] w-full shrink-0 overflow-hidden rounded-l-[3px] rounded-r-xl border border-amber-300/80 shadow-md shadow-amber-500/20 transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:shadow-xl group-hover:shadow-amber-500/30">
        {/* Book Spine (Gáy sách 3D bên trái) */}
        <div className="relative flex h-full w-[12%] shrink-0 flex-col items-center justify-between border-r border-amber-600/30 bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#E08E0B] py-3 shadow-inner">
          {/* Subtle spine ridge highlights */}
          <div className="absolute inset-y-0 left-0 w-0.5 bg-white/40" />
          <div className="absolute inset-y-0 right-0 w-0.5 bg-amber-700/25" />

          <span className="rotate-180 text-[12px] font-black tracking-widest text-[#FFFBEB] uppercase drop-shadow-[0_1px_1px_rgba(146,64,14,0.35)] [writing-mode:vertical-rl] sm:text-[9px]">
            QUYỂN {chapter}
          </span>
        </div>

        {/* Front Book Cover (Bìa chính) */}
        <div className="relative flex h-full flex-1 flex-col justify-between overflow-hidden bg-gradient-to-b from-[#FFF9D6] via-[#FDE68A] to-[#F5C542] p-2 sm:p-2.5">
          {/* Subtle inner ornamental gold border */}
          <div className="pointer-events-none absolute inset-1.5 z-10 rounded-sm border border-amber-500/30" />

          {/* Sunlit sheen & soft golden spine crease */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-amber-500/15 via-white/25 to-amber-400/10" />
          <div className="pointer-events-none absolute top-0 bottom-0 left-0 w-2 bg-gradient-to-r from-amber-600/25 to-transparent" />

          {/* Category Name Header on Cover */}
          <div className="relative z-10 px-0.5 pt-1 text-center">
            <span
              title={displayCategoryName}
              className="line-clamp-2 block font-serif text-[10px] leading-tight font-extrabold tracking-wider text-[#92400E] uppercase drop-shadow-[0_1px_0_rgba(255,255,255,0.75)] sm:text-[9px] xl:text-[10px]"
            >
              {coverCategoryName}
            </span>
            <div className="mx-auto mt-1 h-[1.5px] w-8 rounded-full bg-gradient-to-r from-transparent via-amber-500/70 to-transparent" />
          </div>

          {/* Cover Buddhist Artwork Illustration (Kích thước được thu gọn cân đối) */}
          <div className="absolute inset-x-1 bottom-0.5 z-0 flex h-[58%] items-center justify-center overflow-hidden rounded-sm [mask-image:linear-gradient(to_bottom,transparent_0%,black_14%,black_100%)]">
            <Image
              src={coverImage}
              alt={displayTitle}
              fill
              sizes="(max-width: 640px) 150px, (max-width: 1024px) 200px, 240px"
              className="object-contain object-bottom drop-shadow-[0_2px_6px_rgba(217,119,6,0.2)] transition-transform duration-500 group-hover:scale-105"
            />
          </div>

          {/* Floating Circular Play Button */}
          <button
            type="button"
            onClick={handlePlayClick}
            aria-label={`Nghe Quyển ${chapter}`}
            title={`Nghe ngay Quyển ${chapter}`}
            className="absolute right-2 bottom-2 z-20 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/80 bg-gradient-to-br from-amber-400 to-amber-500 text-white shadow-md shadow-amber-600/30 transition-all duration-200 hover:scale-110 hover:from-amber-500 hover:to-amber-600 active:scale-95 sm:h-8 sm:w-8"
          >
            <Play className="ml-0.5 h-3.5 w-3.5 fill-white sm:h-4 sm:w-4" />
          </button>
        </div>
      </div>

      {/* Book Metadata below the 3D book */}
      <div className="mt-2.5 min-w-0 space-y-0.5">
        <h4
          title={displayTitle}
          className="truncate leading-tight font-bold text-amber-900 uppercase transition-colors group-hover:text-amber-600 text-base"
        >
          {displayTitle}
        </h4>

        <p className="text-[11px] font-medium text-amber-700/80 sm:text-xs">
          {chapterItem.count} tập
        </p>
      </div>
    </div>
  );
};
