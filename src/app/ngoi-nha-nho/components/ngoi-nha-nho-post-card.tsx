"use client";

import { Calendar, ChevronRight, FolderTree } from "lucide-react";
import Link from "next/link";
import React from "react";

import type { PostItemType } from "@/api/post/post.type";
import { DEFAULT_POST_THUMBNAIL } from "@/constants";
import { HighlightedText } from "@/lib/highlight";

export interface NgoiNhaNhoPostCardProps {
  post: PostItemType;
  groupName?: string;
  searchHighlight?: string;
}

function formatVietnameseDate(dateStr?: string | null): string | null {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export const NgoiNhaNhoPostCard: React.FC<NgoiNhaNhoPostCardProps> = ({
  post,
  groupName,
  searchHighlight,
}) => {
  const trimmedHighlight = searchHighlight?.trim() || "";
  const postSlug = encodeURIComponent(post.slug || post.id || "");
  const postUrl = trimmedHighlight
    ? `/ngoi-nha-nho/${postSlug}?search=${encodeURIComponent(trimmedHighlight)}`
    : `/ngoi-nha-nho/${postSlug}`;
  const thumbnailSrc = post.thumbnailUrl || DEFAULT_POST_THUMBNAIL;
  const groupBadgeLabel = post.group?.name || groupName || "Ngôi Nhà Nhỏ";
  const formattedCreatedAt = formatVietnameseDate(post.createdAt);

  return (
    <Link
      href={postUrl}
      className="group flex flex-col overflow-hidden rounded-3xl border border-[#EDE5D8]/95 bg-white shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg cursor-pointer"
    >
      {/* 1. Thumbnail */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-amber-50 border-b border-amber-900/5">
        <img
          src={thumbnailSrc}
          alt={post.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = DEFAULT_POST_THUMBNAIL;
          }}
        />
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* 2. Badge Group Name */}
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-100/90 px-2.5 py-1 text-[11px] font-semibold text-amber-900 shadow-2xs">
            <FolderTree className="h-3 w-3 shrink-0 text-amber-700" />
            <span className="truncate max-w-[220px]">{groupBadgeLabel}</span>
          </span>
        </div>

        {/* 3. Post Title */}
        <h2 className="mb-4 text-base sm:text-[17px] font-bold leading-snug text-neutral-900 line-clamp-2 transition-colors group-hover:text-amber-800">
          {trimmedHighlight ? (
            <HighlightedText text={post.title} highlight={trimmedHighlight} />
          ) : (
            post.title
          )}
        </h2>

        {/* 4. Created At */}
        <div className="mt-auto pt-3.5 flex items-center justify-between border-t border-amber-100/80 text-xs text-neutral-500">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Calendar className="h-3.5 w-3.5 text-amber-700/80" />
            <span>{formattedCreatedAt || "Đang cập nhật"}</span>
          </span>
          <span className="inline-flex items-center gap-0.5 font-semibold text-amber-800 opacity-80 transition-opacity group-hover:opacity-100">
            <span>Xem bài</span>
            <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
};
