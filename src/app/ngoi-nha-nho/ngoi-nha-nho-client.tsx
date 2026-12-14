"use client";

import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Home,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { useMemo, useState } from "react";

import { useGetNgoiNhaNhoPosts } from "@/api/post";
import type { NgoiNhaNhoGroupItem, PostItemType } from "@/api/post/post.type";
import { MainLayout } from "@/components/layout";
import {
  NgoiNhaNhoGroupTabs,
  getGroupTabKey,
} from "./components/ngoi-nha-nho-group-tabs";
import { NgoiNhaNhoPostCard } from "./components/ngoi-nha-nho-post-card";

function NgoiNhaNhoGroupedSkeleton() {
  return (
    <div className="space-y-6">
      {/* Tabs skeleton */}
      <div className="mx-auto w-full sm:w-[70%] grid grid-cols-2 gap-2 rounded-2xl border border-[#EDE3D2] bg-white/90 p-1.5 shadow-2xs">
        <div className="h-12 animate-pulse rounded-xl bg-amber-100/70" />
        <div className="h-12 animate-pulse rounded-xl bg-neutral-100" />
      </div>

      {/* Cards grid skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="overflow-hidden rounded-3xl border border-[#EDE5D8] bg-white shadow-2xs"
          >
            <div className="aspect-[16/10] w-full animate-pulse bg-amber-100/50" />
            <div className="p-4 sm:p-5 space-y-3">
              <div className="h-5 w-32 animate-pulse rounded-full bg-amber-100/70" />
              <div className="space-y-2">
                <div className="h-4 w-full animate-pulse rounded bg-neutral-200/80" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-neutral-200/80" />
              </div>
              <div className="pt-3 border-t border-amber-100/70">
                <div className="h-3.5 w-24 animate-pulse rounded bg-neutral-100" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export const NgoiNhaNhoClient: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlGroupParam = searchParams.get("group");

  const [selectedTabKey, setSelectedTabKey] = useState<string | null>(
    urlGroupParam
  );

  const {
    data: response,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useGetNgoiNhaNhoPosts();

  const groups: NgoiNhaNhoGroupItem[] = useMemo(
    () => response?.data ?? [],
    [response]
  );

  // Resolve active group cleanly (fallback to first group)
  const activeGroup = useMemo<NgoiNhaNhoGroupItem | null>(() => {
    if (groups.length === 0) return null;
    if (selectedTabKey) {
      const matched = groups.find((g) => getGroupTabKey(g) === selectedTabKey);
      if (matched) return matched;
    }
    if (urlGroupParam) {
      const matchedFromUrl = groups.find(
        (g) => getGroupTabKey(g) === urlGroupParam
      );
      if (matchedFromUrl) return matchedFromUrl;
    }
    return groups[0];
  }, [groups, selectedTabKey, urlGroupParam]);

  const activeTabKey = activeGroup ? getGroupTabKey(activeGroup) : null;

  const handleSelectTab = (group: NgoiNhaNhoGroupItem) => {
    const key = getGroupTabKey(group);
    setSelectedTabKey(key);

    const params = new URLSearchParams(searchParams.toString());
    if (group.groupId) {
      params.set("group", group.groupId);
    } else {
      params.delete("group");
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const activePosts: PostItemType[] = activeGroup?.posts ?? [];

  return (
    <MainLayout activeId="ngoi-nha-nho">
      <div className="space-y-6 pb-12">
        {/* 1. Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-neutral-500 font-medium flex-wrap"
        >
          <Link
            href="/"
            className="flex items-center gap-1.5 transition-colors hover:text-amber-800"
          >
            <Home className="h-3.5 w-3.5 text-neutral-400" />
            <span>Trang chủ</span>
          </Link>
          <ChevronRight className="h-3 w-3 text-neutral-400" />
          <span className="text-amber-900 font-semibold">Ngôi Nhà Nhỏ</span>
        </nav>

        {/* 2. Main Content: Tabs + Post Cards Grid */}
        {isLoading ? (
          <NgoiNhaNhoGroupedSkeleton />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-rose-200/80 bg-rose-50/50 p-8 sm:p-12 text-center shadow-2xs">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <BookOpen className="h-6 w-6" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-neutral-900">
              Không thể tải danh sách bài viết
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-neutral-600 max-w-md">
              {(error as Error)?.message ||
                "Đã có lỗi xảy ra khi kết nối máy chủ. Vui lòng thử lại sau."}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-800 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-amber-900 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-[#EDE5D8] bg-white/70 p-12 text-center shadow-2xs">
            <div className="mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-800 border border-amber-200/60">
              <Sparkles className="h-7 w-7 text-amber-700" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-neutral-900">
              Chưa có bài viết Ngôi Nhà Nhỏ nào
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-neutral-500 max-w-sm">
              Các bài viết về Ngôi Nhà Nhỏ sẽ sớm được cập nhật. Kính mong quý
              Phật tử hoan hỷ đón đọc.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-800 px-4 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-amber-900 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Quay về trang chủ</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Group Tabs Bar */}
            <NgoiNhaNhoGroupTabs
              groups={groups}
              activeTabKey={activeTabKey}
              onSelectGroup={handleSelectTab}
            />

            {/* Active Group Meta Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div className="flex items-center gap-2 font-medium text-neutral-600">
                <span className="flex h-2 w-2 rounded-full bg-amber-500" />
                <span>
                  Hiển thị{" "}
                  <strong className="text-neutral-900">
                    {activePosts.length}
                  </strong>{" "}
                  bài viết trong{" "}
                  <strong className="text-amber-900">
                    {activeGroup?.groupName}
                  </strong>
                </span>
              </div>

              {isFetching && !isLoading && (
                <span className="inline-flex items-center gap-1.5 text-xs text-amber-700">
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  <span>Đang đồng bộ...</span>
                </span>
              )}
            </div>

            {/* Post Cards Grid */}
            {activePosts.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-[#EDE5D8] bg-white/75 p-10 sm:p-12 text-center shadow-2xs">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-800 border border-amber-200/60">
                  <BookOpen className="h-6 w-6 text-amber-700" />
                </div>
                <h3 className="text-base font-bold text-neutral-900">
                  Chưa có bài viết trong nhóm này
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-neutral-500 max-w-sm">
                  Các bài viết thuộc nhóm &ldquo;{activeGroup?.groupName}&rdquo; sẽ sớm được cập nhật.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {activePosts.map((post, index) => (
                  <NgoiNhaNhoPostCard
                    key={post.id || post.slug || index}
                    post={post}
                    groupName={activeGroup?.groupName}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </MainLayout>
  );
};
