"use client";

import {
  AlertCircle,
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  ChevronRight,
  Home,
  Pause,
  Play,
  RefreshCw,
  Share2,
  Sparkles,
  Tag,
  Volume2,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useMemo, useState } from "react";

import { useGetGioiThieuPosts } from "@/api/post";
import type { PostItemType } from "@/api/post/post.type";
import { MainLayout } from "@/components/layout";
import { PdfViewer, PostContentRenderer } from "@/components/post";
import { NormalPostSkeleton } from "@/components/skeletons";
import { DEFAULT_POST_THUMBNAIL, GIOI_THIEU_SLUG } from "@/constants";
import { formatTime } from "@/lib/utils";
import {
  useAudioPlayerStore,
  useFavoritesStore,
  useIsFavorite,
} from "@/stores";

function findPdfAttachment(post: PostItemType) {
  const isPdf = (
    att?: {
      fileUrl?: string | null;
      fileName?: string | null;
      mimeType?: string | null;
    } | null
  ) => {
    if (!att || !att.fileUrl) return false;
    const mime = att.mimeType?.toLowerCase() || "";
    const name = att.fileName?.toLowerCase() || "";
    const url = att.fileUrl.toLowerCase();
    return mime.includes("pdf") || name.endsWith(".pdf") || url.includes(".pdf");
  };

  if (post.attachments && post.attachments.length > 0) {
    const found = post.attachments.find(isPdf);
    if (found) return found;
  }

  if (isPdf(post.attachment)) {
    return post.attachment;
  }

  return null;
}

interface GioiThieuArticleCardProps {
  post: PostItemType;
  pathname: string;
  onNotify: (message: string) => void;
}

const GioiThieuArticleCard: React.FC<GioiThieuArticleCardProps> = ({
  post,
  pathname,
  onNotify,
}) => {
  const currentTrack = useAudioPlayerStore((s) => s.currentTrack);
  const isGlobalPlaying = useAudioPlayerStore((s) => s.isPlaying);
  const playTrack = useAudioPlayerStore((s) => s.playTrack);
  const togglePlay = useAudioPlayerStore((s) => s.togglePlay);

  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const isBookmarked = useIsFavorite(post.id);
  const [isCopied, setIsCopied] = useState(false);

  const isCurrentPostPlaying =
    currentTrack?.id === post.id && isGlobalPlaying;

  const pdfAttachment = useMemo(() => findPdfAttachment(post), [post]);

  const handleToggleAudio = () => {
    if (!post.audio?.audioUrl) return;
    if (currentTrack?.id === post.id) {
      togglePlay();
    } else {
      playTrack({
        id: post.id,
        title: post.title,
        slug: post.slug || post.id,
        authorName: post.author?.name || "Ban biên tập Phật Pháp",
        categoryName: post.category?.name || "Giới thiệu về Pháp Môn Tâm Linh",
        categorySlug: post.category?.slug || GIOI_THIEU_SLUG,
        postUrl: `${pathname}/${encodeURIComponent(post.slug || post.id)}`,
        thumbnailUrl: post.thumbnailUrl || DEFAULT_POST_THUMBNAIL,
        audioUrl: post.audio.audioUrl,
        duration: post.audio.duration || undefined,
      });
    }
  };

  const handleToggleFavorite = () => {
    const isSaved = toggleFavorite({
      id: post.id,
      title: post.title,
      slug: post.slug || post.id,
      authorName: post.author?.name || "Ban biên tập Phật Pháp",
      categoryName: post.category?.name || "Giới thiệu về Pháp Môn Tâm Linh",
      thumbnailUrl: post.thumbnailUrl || DEFAULT_POST_THUMBNAIL,
    });
    onNotify(
      isSaved ? "Đã lưu bài viết vào mục Yêu thích!" : "Đã bỏ lưu bài viết."
    );
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      const shareUrl = `${window.location.origin}/gioi-thieu-ve-phap-mon-tam-linh/${encodeURIComponent(
        post.slug || post.id
      )}`;
      navigator.clipboard.writeText(shareUrl);
      setIsCopied(true);
      onNotify("Đã sao chép liên kết bài viết!");
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  return (
    <article className="overflow-hidden rounded-3xl border border-[#EDE5D8]/90 bg-white/95 p-5 shadow-xs sm:p-8 space-y-6">
      {/* Category Badge & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100/80 px-3 py-1 text-xs font-bold text-amber-900">
            <Tag className="h-3 w-3 text-amber-700" />
            <span>{post.category?.name || "Giới thiệu về Pháp Môn Tâm Linh"}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleFavorite}
            title={isBookmarked ? "Bỏ lưu bài viết" : "Lưu vào yêu thích"}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition shadow-2xs cursor-pointer ${
              isBookmarked
                ? "border-amber-400 bg-amber-100/90 text-amber-900 font-bold"
                : "border-[#EDE5D8] bg-white text-neutral-600 hover:bg-[#FAF7F0] hover:text-amber-800"
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${
                isBookmarked ? "fill-amber-700 text-amber-700" : ""
              }`}
            />
            <span>{isBookmarked ? "Đã lưu" : "Lưu bài"}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            title="Sao chép liên kết bài viết"
            className="flex items-center gap-1.5 rounded-xl border border-[#EDE5D8] bg-white px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-[#FAF7F0] hover:text-amber-800 transition shadow-2xs cursor-pointer"
          >
            {isCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700">Đã chép</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span>Chia sẻ</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Post Title & Meta */}
      <div>
        <Link
          href={`/gioi-thieu-ve-phap-mon-tam-linh/${encodeURIComponent(
            post.slug || post.id
          )}`}
          className="group block"
        >
          <h2
            className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl leading-snug group-hover:text-amber-800 transition-colors"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            {post.title}
          </h2>
        </Link>

        <div className="mt-3 flex items-center gap-4 text-xs text-neutral-500 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            <span className="font-semibold text-neutral-700">
              {post.author?.name || "Ban biên tập Phật Pháp"}
            </span>
          </div>

          <span className="text-neutral-300">•</span>

          <div className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-neutral-400" />
            <span>
              {post.createdAt
                ? new Date(post.createdAt).toLocaleDateString("vi-VN")
                : "Hằng ngày"}
            </span>
          </div>
        </div>
      </div>

      {/* Optional Audio Player */}
      {post.audio?.audioUrl && (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 shadow-2xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleToggleAudio}
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-amber-600 text-white shadow-xs transition hover:bg-amber-700"
            >
              {isCurrentPostPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              )}
            </button>
            <div>
              <h4 className="text-xs font-bold text-amber-950 sm:text-sm">
                {isCurrentPostPlaying
                  ? "Đang phát audio..."
                  : "Nghe thuyết giảng / giới thiệu"}
              </h4>
              <span className="text-[11px] text-amber-800/80">
                {post.audio.duration ? formatTime(post.audio.duration) : "Audio"}
              </span>
            </div>
          </div>
          <Volume2 className="h-5 w-5 text-amber-700 shrink-0 opacity-80" />
        </div>
      )}

      {/* Optional Thumbnail */}
      {post.thumbnailUrl && (
        <div className="relative max-h-96 w-full overflow-hidden rounded-2xl border border-amber-900/10 bg-amber-50 shadow-xs">
          <img
            src={post.thumbnailUrl}
            alt={post.title}
            className="max-h-96 w-full object-cover object-center"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
        </div>
      )}

      {/* Optional PDF Attachment */}
      {pdfAttachment?.fileUrl && (
        <div className="pt-1">
          <PdfViewer
            fileUrl={pdfAttachment.fileUrl}
            fileName={pdfAttachment.fileName || post.title}
            fileSize={pdfAttachment.fileSize}
            slug={post.slug}
          />
        </div>
      )}

      {/* Post Content */}
      <div className="pt-1">
        <PostContentRenderer
          content={post.content}
          category={post.category || GIOI_THIEU_SLUG}
          post={post}
        />
      </div>
    </article>
  );
};

export const GioiThieuClient: React.FC = () => {
  const pathname = usePathname();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const {
    data: response,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetGioiThieuPosts();

  const posts: PostItemType[] = useMemo(() => {
    if (!response) return [];
    if (Array.isArray(response)) return response;
    if (Array.isArray(response.data)) return response.data;
    return [];
  }, [response]);

  const handleNotify = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  return (
    <MainLayout activeId="practice">
      <div className="mx-auto w-full max-w-5xl space-y-6 sm:space-y-8 pb-12">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs sm:text-sm text-neutral-500 font-medium flex-wrap"
        >
          <Link
            href="/"
            className="flex items-center gap-1.5 hover:text-amber-800 transition"
          >
            <Home className="h-4 w-4" />
            <span>Trang chủ</span>
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-400" />
          <span className="font-semibold text-amber-900">
            Giới thiệu về Pháp Môn Tâm Linh
          </span>
        </nav>

        {/* Page Hero Header */}
        <div className="relative overflow-hidden rounded-3xl border border-[#EDE3D2] bg-gradient-to-br from-[#FFFDF9] via-[#FAF5EB] to-[#F5ECE0] p-6 sm:p-8 shadow-xs">
          <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-amber-200/40 blur-3xl" />
          <div className="relative z-10 space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/80 bg-amber-100/80 px-3 py-1 text-xs font-semibold text-amber-900 shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-amber-700" />
              <span>Giới thiệu Pháp Môn</span>
            </div>
            <h1
              className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Giới thiệu về Pháp Môn Tâm Linh
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed max-w-2xl">
              Tìm hiểu căn bản về Pháp Môn Tâm Linh, phương pháp tu học và hành trì trong đời sống hằng ngày.
            </p>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && <NormalPostSkeleton />}

        {/* Error State */}
        {!isLoading && isError && (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold">
                  Không thể tải bài viết Giới thiệu về Pháp Môn Tâm Linh
                </h3>
                <p className="text-xs text-red-600/90 mt-1">
                  {error?.message ||
                    "Vui lòng kiểm tra lại kết nối mạng hoặc thử lại."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-xl bg-red-100 px-3.5 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-200 flex items-center gap-1.5 shrink-0 transition cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && posts.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-[#EDE5D8]/90 bg-white/95 p-12 text-center shadow-xs">
            <BookOpen className="h-10 w-10 text-neutral-300 mb-3" />
            <h3 className="text-base font-bold text-neutral-800">
              Chưa có bài viết Giới thiệu về Pháp Môn Tâm Linh
            </h3>
            <p className="text-xs text-neutral-500 mt-1 max-w-md">
              Hiện chưa có bài viết nào thuộc chuyên mục Giới thiệu về Pháp Môn Tâm Linh trong hệ thống. Vui lòng quay lại sau.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-800 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-900 transition"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Về trang chủ</span>
            </Link>
          </div>
        )}

        {/* All Posts Stacked Sequentially */}
        {!isLoading && !isError && posts.length > 0 && (
          <div className="space-y-6 sm:space-y-8">
            {posts.map((post) => (
              <GioiThieuArticleCard
                key={post.id || post.slug}
                post={post}
                pathname={pathname || "/gioi-thieu-ve-phap-mon-tam-linh"}
                onNotify={handleNotify}
              />
            ))}
          </div>
        )}

        {/* Toast Alert */}
        {toastMessage && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-neutral-900/90 text-white border border-neutral-700 px-4 py-2 text-xs font-semibold shadow-xl backdrop-blur-md z-50 animate-in fade-in slide-in-from-bottom-2">
            {toastMessage}
          </div>
        )}
      </div>
    </MainLayout>
  );
};
