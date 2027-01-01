"use client";

import { BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import React, { useCallback, useEffect, useRef, useState } from "react";

import type { PostItemType } from "@/api/post/post.type";
import {
  computeHorizontalScrollState,
  type HorizontalScrollState,
} from "./horizontal-scroll-state";

export interface PostSwitcherBarProps {
  posts: PostItemType[];
  activePostId?: string | null;
  categoryLabel: string;
  onSelectPost: (postId: string) => void;
}

export const PostSwitcherBar: React.FC<PostSwitcherBarProps> = ({
  posts,
  activePostId,
  categoryLabel,
  onSelectPost,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [scrollState, setScrollState] = useState<HorizontalScrollState>({
    canScrollLeft: false,
    canScrollRight: false,
  });

  const updateScrollState = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) {
      setScrollState({ canScrollLeft: false, canScrollRight: false });
      return;
    }
    const next = computeHorizontalScrollState(
      el.scrollLeft,
      el.clientWidth,
      el.scrollWidth,
      posts.length
    );
    setScrollState((prev) =>
      prev.canScrollLeft === next.canScrollLeft &&
      prev.canScrollRight === next.canScrollRight
        ? prev
        : next
    );
  }, [posts.length]);

  useEffect(() => {
    updateScrollState();
    const el = scrollContainerRef.current;
    if (!el) return;

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => updateScrollState());
      observer.observe(el);
    }
    window.addEventListener("resize", updateScrollState);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState, posts]);

  if (posts.length <= 1) return null;

  const scrollByDirection = (direction: "left" | "right") => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === "left" ? -240 : 240,
      behavior: "smooth",
    });
  };

  return (
    <div className="rounded-2xl border border-amber-200/90 bg-[#FDFBF7] p-3 sm:p-4 shadow-2xs">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-xs font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 text-amber-700" />
          <span>
            Các bài {categoryLabel} ({posts.length} bài)
          </span>
        </span>
        <span className="text-[11px] text-neutral-400">
          Chọn bài để xem chi tiết
        </span>
      </div>

      <div className="relative">
        {scrollState.canScrollLeft && (
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center bg-gradient-to-r from-[#FDFBF7] via-[#FDFBF7]/90 to-transparent pr-5">
            <div className="relative flex items-center justify-center">
              <span className="pointer-events-none absolute inline-flex h-full w-full animate-ping rounded-full bg-[#b45309]/45" />
              <button
                type="button"
                onClick={() => scrollByDirection("left")}
                aria-label={`Cuộn sang trái để xem thêm bài ${categoryLabel}`}
                className="pointer-events-auto relative flex h-8 w-8 items-center justify-center rounded-full border border-amber-300 bg-white text-amber-800 shadow-sm transition hover:bg-amber-50 hover:text-amber-950 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4 animate-nudge-left" />
              </button>
            </div>
          </div>
        )}

        <div
          ref={scrollContainerRef}
          onScroll={updateScrollState}
          className="overflow-x-auto scroll-smooth py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div className="mx-auto flex w-max min-w-full flex-nowrap items-stretch justify-center gap-2.5 px-1">
            {posts.map((post, idx) => {
              const isCurrent = activePostId === post.id;
              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onSelectPost(post.id)}
                  title={post.title}
                  className={`inline-flex shrink-0 items-center justify-center gap-2 max-w-[240px] sm:max-w-[260px] px-3.5 py-2 rounded-xl text-center text-xs font-semibold transition-all cursor-pointer whitespace-normal break-words leading-snug active:scale-[0.98] ${
                    isCurrent
                      ? "bg-amber-700 text-white border border-amber-800 shadow-sm ring-2 ring-amber-500/25"
                      : "bg-white text-neutral-800 border border-amber-200/90 shadow-xs hover:-translate-y-0.5 hover:border-amber-400 hover:bg-amber-50/90 hover:text-amber-900 hover:shadow-sm"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                      isCurrent
                        ? "bg-white/20 text-white"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span>{post.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {scrollState.canScrollRight && (
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 flex items-center bg-gradient-to-l from-[#FDFBF7] via-[#FDFBF7]/90 to-transparent pl-5">
            <div className="relative flex items-center justify-center">
              <span className="pointer-events-none absolute inline-flex h-full w-full animate-ping rounded-full bg-[#b45309]/45" />
              <button
                type="button"
                onClick={() => scrollByDirection("right")}
                aria-label={`Cuộn sang phải để xem thêm bài ${categoryLabel}`}
                className="pointer-events-auto relative flex h-8 w-8 items-center justify-center rounded-full border border-amber-300 bg-white text-amber-800 shadow-sm transition hover:bg-amber-50 hover:text-amber-950 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4 animate-nudge-right" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
