"use client";

import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Home,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";

import { useGetPostsByCategory, useSearchPosts } from "@/api/post";
import type { PostItemType } from "@/api/post/post.type";
import { MainLayout } from "@/components/layout";
import { CategoryPostListItem } from "@/components/post/category-post-list-item";
import { NgoiNhaNhoSkeleton } from "@/components/skeletons";
import { trackSearch } from "@/lib/gtm";

const PAGE_SIZE = 15;

export interface CategoryPostListViewProps {
  /** Optional UUID of the category (to query by category_id directly) */
  categoryId?: string;
  /** Slug of the category (e.g. 'thap-huong-ban-tho-phat' or 'ngoi-nha-nho') */
  categorySlug: string;
  /** Human-readable title of the category (e.g. 'Thắp hương bàn thờ Phật' or 'Ngôi Nhà Nhỏ') */
  categoryTitle: string;
  /** Subtitle / Description displayed on the hero header */
  categoryDescription?: string;
  /** Badge text shown in hero banner (e.g. 'Nghi Thức Trang Nghiêm' or 'Pháp Bảo Tu Tập') */
  heroBadgeLabel?: string;
  /** Base URL for detail routing (e.g. '/thap-huong-ban-tho-phat' or '/ngoi-nha-nho') */
  basePostUrl: string;
  /** Search placeholder text */
  searchPlaceholder?: string;
  /** Navigation item ID for the active sidebar tab */
  activeNavId?: string;
}

export const CategoryPostListView: React.FC<CategoryPostListViewProps> = ({
  categoryId,
  categorySlug,
  categoryTitle,
  categoryDescription,
  heroBadgeLabel = "Pháp Bảo Tu Tập",
  basePostUrl,
  searchPlaceholder,
  activeNavId = "practice",
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlSearch = searchParams.get("search") || searchParams.get("q") || "";

  const [page, setPage] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState<string>(urlSearch);
  const [debouncedSearch, setDebouncedSearch] = useState<string>(urlSearch);

  // Sync state if URL search query changes externally
  useEffect(() => {
    setSearchQuery(urlSearch);
    setDebouncedSearch(urlSearch);
  }, [urlSearch]);

  // Debounced search query & URL parameter update
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchQuery.trim();
      setDebouncedSearch(trimmed);
      setPage(1);

      const params = new URLSearchParams(searchParams.toString());
      if (trimmed) {
        params.set("search", trimmed);
        params.delete("q");
      } else {
        params.delete("search");
        params.delete("q");
      }
      const qs = params.toString();
      const newUrl = qs ? `${pathname}?${qs}` : pathname;
      router.replace(newUrl, { scroll: false });
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery, pathname, router, searchParams]);

  const isSearching = Boolean(debouncedSearch);

  // 1. Regular category query (when not searching)
  const categoryPostsQuery = useGetPostsByCategory(
    {
      ...(categoryId ? { category_id: categoryId } : { category_name: categorySlug }),
      limit: 100,
    },
    { enabled: !isSearching }
  );

  // 2. Search query within category (when searching)
  const searchPostsQuery = useSearchPosts(
    {
      category: categorySlug,
      search: debouncedSearch,
      limit: 100,
    },
    { enabled: isSearching }
  );

  const activeQuery = isSearching ? searchPostsQuery : categoryPostsQuery;
  const { isLoading, isError, error, refetch, isFetching } = activeQuery;
  const rawPosts: PostItemType[] = activeQuery.data?.data || [];

  // Sort by createdAt ascending (tăng dần: cũ -> mới nhất)
  const sortedPosts = useMemo(() => {
    const list = [...rawPosts];
    return list.sort((a, b) => {
      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return timeA - timeB;
    });
  }, [rawPosts]);

  // Debounced search tracking for GTM & GA4
  useEffect(() => {
    if (!debouncedSearch) return;
    trackSearch({
      searchTerm: debouncedSearch,
      searchLocation: categorySlug,
      resultsCount: sortedPosts.length,
    });
  }, [debouncedSearch, sortedPosts.length, categorySlug]);

  // Pagination calculations based on sorted posts
  const totalPosts = sortedPosts.length;
  const totalPages = Math.max(1, Math.ceil(totalPosts / PAGE_SIZE));

  const hasNextPage = page < totalPages;
  const hasPrevPage = page > 1;

  const handleClearSearch = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setPage(1);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("search");
    params.delete("q");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  // Sliced posts for current page view
  const paginatedPosts = useMemo(() => {
    const startIndex = (page - 1) * PAGE_SIZE;
    return sortedPosts.slice(startIndex, startIndex + PAGE_SIZE);
  }, [sortedPosts, page]);

  const handleNextPage = () => {
    if (!hasNextPage) return;
    setPage((prev) => prev + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePrevPage = () => {
    if (!hasPrevPage) return;
    setPage((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleGoToPage = (targetPage: number) => {
    if (targetPage === page) return;
    setPage(targetPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <MainLayout activeId={activeNavId}>
      <div className="space-y-6 sm:space-y-8 pb-12">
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
          <span className="text-amber-900 font-semibold">{categoryTitle}</span>
        </nav>

        {/* 2. Hero Header Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-[#EDE3D2] bg-gradient-to-br from-[#FFFDF9] via-[#FAF5EB] to-[#F5ECE0] p-6 sm:p-8 shadow-xs">
          {/* Subtle background glow effect */}
          <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-amber-200/40 blur-3xl" />
          <div className="pointer-events-none absolute -left-12 -bottom-12 h-64 w-64 rounded-full bg-amber-100/50 blur-3xl" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/80 bg-amber-100/80 px-3 py-1 text-xs font-semibold text-amber-900 shadow-2xs backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5 text-amber-700" />
                <span>{heroBadgeLabel}</span>
              </div>

              <h1
                className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-neutral-900"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                {categoryTitle}
              </h1>

              {categoryDescription && (
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  {categoryDescription}
                </p>
              )}
            </div>

            {/* Quick Search Bar */}
            <div className="w-full md:w-80 shrink-0">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder || `Tìm kiếm bài viết ${categoryTitle}...`}
                  className="w-full rounded-2xl border border-amber-200/80 bg-white/90 py-2.5 pl-10 pr-9 text-base sm:text-sm text-neutral-800 placeholder-neutral-400 shadow-2xs outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-200/60"
                />
                {searchQuery && (
                  <button
                    onClick={handleClearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 cursor-pointer"
                    aria-label="Xóa tìm kiếm"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 3. List Header Info */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2 font-medium text-neutral-600">
            <span className="flex h-2 w-2 rounded-full bg-amber-500" />
            <span>
              {isLoading
                ? "Đang tải danh sách bài viết..."
                : `Hiển thị ${paginatedPosts.length} bài viết`}
            </span>
            {totalPosts > 0 ? (
              <span className="text-neutral-400">
                • Tổng cộng {totalPosts} bài
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1.5 text-xs text-amber-700">
                <RefreshCw className="h-3 w-3 animate-spin" />
                <span>Đang đồng bộ...</span>
              </span>
            )}
            <span className="rounded-full bg-white px-3 py-1 font-semibold text-neutral-700 shadow-2xs border border-neutral-200/60">
              Trang {page} {totalPages > 1 ? `/ ${totalPages}` : ""}
            </span>
          </div>
        </div>

        {/* 4. Modern Post Cards List */}
        {isLoading ? (
          <NgoiNhaNhoSkeleton count={PAGE_SIZE} />
        ) : isError ? (
          /* Error State */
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
              onClick={() => refetch()}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-800 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-amber-900 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        ) : sortedPosts.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center rounded-3xl border border-[#EDE5D8] bg-white/70 p-12 text-center shadow-2xs">
            <div className="mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-800 border border-amber-200/60">
              <Sparkles className="h-7 w-7 text-amber-700" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-neutral-900">
              {debouncedSearch
                ? "Không tìm thấy bài viết phù hợp"
                : `Chưa có bài viết ${categoryTitle} nào`}
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-neutral-500 max-w-sm">
              {debouncedSearch
                ? `Không có kết quả nào cho "${debouncedSearch}". Hãy thử tìm kiếm với từ khóa khác.`
                : `Các bài viết về ${categoryTitle} sẽ sớm được cập nhật. Kính mong quý Phật tử hoan hỷ đón đọc.`}
            </p>
            {debouncedSearch ? (
              <button
                onClick={handleClearSearch}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 shadow-2xs hover:bg-neutral-50 cursor-pointer"
              >
                <span>Xóa bộ lọc tìm kiếm</span>
              </button>
            ) : (
              <Link
                href="/"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-800 px-4 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-amber-900 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Quay về trang chủ</span>
              </Link>
            )}
          </div>
        ) : (
          /* Modern List View */
          <div className="flex flex-col space-y-3.5 sm:space-y-4">
            {paginatedPosts.map((post, index) => (
              <CategoryPostListItem
                key={post.id || post.slug || index}
                post={post}
                itemIndex={(page - 1) * PAGE_SIZE + index + 1}
                categoryTitle={categoryTitle}
                basePostUrl={basePostUrl}
                searchQuery={debouncedSearch}
              />
            ))}
          </div>
        )}

        {/* 5. Pagination Controls */}
        {!isLoading && !isError && sortedPosts.length > 0 && totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-[#EDE5D8]">
            <div className="text-xs text-neutral-500 order-2 sm:order-1">
              Trang <span className="font-bold text-neutral-800">{page}</span> trên tổng số{" "}
              <span className="font-bold text-neutral-800">{totalPages}</span> trang
            </div>

            <div className="flex items-center gap-1.5 order-1 sm:order-2">
              {/* Prev Button */}
              <button
                type="button"
                onClick={handlePrevPage}
                disabled={!hasPrevPage}
                aria-label="Trang trước"
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-semibold transition ${
                  hasPrevPage
                    ? "border-neutral-200 bg-white text-neutral-700 shadow-2xs hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 cursor-pointer"
                    : "border-neutral-100 bg-neutral-50 text-neutral-300 cursor-not-allowed"
                }`}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {/* Numbered Page Buttons with smart ellipsis */}
              {Array.from({ length: totalPages }).map((_, i) => {
                const pageNumber = i + 1;
                const isCurrent = pageNumber === page;
                const isNearCurrent = Math.abs(pageNumber - page) <= 1;
                const isEdge = pageNumber === 1 || pageNumber === totalPages;

                if (!isNearCurrent && !isEdge) {
                  if (pageNumber === 2 || pageNumber === totalPages - 1) {
                    return (
                      <span
                        key={pageNumber}
                        className="px-1 text-xs text-neutral-400 select-none"
                      >
                        ...
                      </span>
                    );
                  }
                  return null;
                }

                return (
                  <button
                    key={pageNumber}
                    type="button"
                    onClick={() => handleGoToPage(pageNumber)}
                    className={`inline-flex h-9 min-w-9 px-2 items-center justify-center rounded-xl text-xs font-semibold transition cursor-pointer ${
                      isCurrent
                        ? "bg-amber-800 text-white shadow-xs"
                        : "border border-neutral-200 bg-white text-neutral-700 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
                    }`}
                  >
                    {pageNumber}
                  </button>
                );
              })}

              {/* Next Button */}
              <button
                type="button"
                onClick={handleNextPage}
                disabled={!hasNextPage}
                aria-label="Trang sau"
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-semibold transition ${
                  hasNextPage
                    ? "border-neutral-200 bg-white text-neutral-700 shadow-2xs hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 cursor-pointer"
                    : "border-neutral-100 bg-neutral-50 text-neutral-300 cursor-not-allowed"
                }`}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

