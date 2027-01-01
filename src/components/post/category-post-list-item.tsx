"use client";

import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Sparkles,
  Tag,
  User,
  Volume2,
} from "lucide-react";
import Link from "next/link";
import React from "react";

import type { PostItemType } from "@/api/post/post.type";
import { DEFAULT_POST_THUMBNAIL } from "@/constants";
import { ContentType } from "@/enums";
import { HighlightedText } from "@/lib/highlight";
import { formatTime } from "@/lib/utils";

export interface CategoryPostListItemProps {
  post: PostItemType;
  itemIndex: number;
  categoryTitle: string;
  basePostUrl: string;
  searchQuery?: string;
}

export const CategoryPostListItem: React.FC<CategoryPostListItemProps> = ({
  post,
  itemIndex,
  categoryTitle,
  basePostUrl,
  searchQuery = "",
}) => {
  const postSlug = encodeURIComponent(post.slug || post.id || "");
  const targetUrl = `${basePostUrl}/${postSlug}`;
  const trimmedSearch = searchQuery.trim();
  const postUrl = trimmedSearch
    ? `${targetUrl}?search=${encodeURIComponent(trimmedSearch)}`
    : targetUrl;

  const displayDate = post.updatedAt || post.createdAt;
  const formattedDate = displayDate
    ? new Date(displayDate).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : null;

  const thumbnailSrc = post.thumbnailUrl || DEFAULT_POST_THUMBNAIL;

  return (
    <Link
      href={postUrl}
      className="group relative flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 sm:gap-6 rounded-3xl border border-[#EDE5D8]/90 bg-white/95 p-4 sm:p-5 shadow-2xs backdrop-blur-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-700 hover:bg-[#FFFBF2] hover:shadow-md cursor-pointer"
    >
      {/* Left Side: Number Badge + Thumbnail + Details */}
      <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 flex-1 min-w-0">
        {/* Index Number Badge */}
        <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-2xl border border-[#EDE5D8] bg-[#FAF4EA] font-bold text-xs sm:text-sm text-amber-900 shadow-2xs transition-colors duration-300 group-hover:border-amber-700 group-hover:bg-amber-700 group-hover:text-white">
          <span>{itemIndex}</span>
        </div>

        {/* Modern Thumbnail Image */}
        <div className="relative w-28 h-20 sm:w-36 sm:h-24 md:w-44 md:h-28 shrink-0 overflow-hidden rounded-2xl border border-amber-900/10 bg-amber-50 shadow-2xs">
          <img
            src={thumbnailSrc}
            alt={post.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = DEFAULT_POST_THUMBNAIL;
            }}
          />
        </div>

        {/* Post Content Details */}
        <div className="space-y-1.5 sm:space-y-2 flex-1 min-w-0">
          {/* Meta badges: Category, Group, Type, Date */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Category Badge */}
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 border border-amber-300/80 shadow-2xs">
              <Tag className="h-2.5 w-2.5 text-amber-700" />
              <span>{post.category?.name || categoryTitle}</span>
            </span>

            {/* Group Badge (if available) */}
            {post.group?.name && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 border border-amber-200/70">
                <Sparkles className="h-2.5 w-2.5 text-amber-600" />
                <span>{post.group.name}</span>
              </span>
            )}

            {/* Content Type Badge */}
            {post.type === ContentType.AUDIO ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800 border border-sky-200/70">
                <Volume2 className="h-2.5 w-2.5 text-sky-600" />
                <span>Audio</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 border border-emerald-200/70">
                <BookOpen className="h-2.5 w-2.5 text-emerald-600" />
                <span>Bài viết</span>
              </span>
            )}

            {/* Published Date */}
            {formattedDate && (
              <span className="text-[11px] font-medium text-neutral-400 flex items-center gap-1">
                <Calendar className="h-3 w-3 text-neutral-400" />
                <span>{formattedDate}</span>
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="text-sm sm:text-base md:text-lg font-bold text-neutral-900 leading-snug group-hover:text-amber-800 transition-colors line-clamp-2">
            <HighlightedText text={post.title} highlight={trimmedSearch} />
          </h3>

          {/* Author & Audio Meta */}
          <div className="flex items-center gap-3 pt-0.5 text-xs text-neutral-400">
            <span className="flex items-center gap-1 text-neutral-500 font-medium truncate">
              <User className="h-3 w-3 text-neutral-400" />
              <span>{post.author?.name || "Ban biên tập Phật Pháp"}</span>
            </span>

            {post.audio?.duration && post.audio.duration > 0 && (
              <span className="flex items-center gap-1 text-amber-700 font-medium">
                <Clock className="h-3 w-3 text-amber-600" />
                <span>{formatTime(post.audio.duration)}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right Side: CTA Button */}
      <div className="flex items-center justify-end sm:justify-center shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100">
        <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-1.5 text-xs font-semibold text-amber-800 shadow-2xs transition-all group-hover:border-amber-700 group-hover:bg-amber-700 group-hover:text-white">
          <span>Đọc bài</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
        </div>
      </div>
    </Link>
  );
};
