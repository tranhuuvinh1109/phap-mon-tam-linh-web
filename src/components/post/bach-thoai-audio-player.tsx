"use client";

import {
  ArrowLeft,
  Bookmark,
  Clock,
  ExternalLink,
  Pause,
  Play,
  Repeat,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";

import type { PostItemType } from "@/api/post/post.type";
import { formatTime } from "@/lib/utils";
import { useAudioPlayerStore, useFavoritesStore, useIsFavorite } from "@/stores";

interface BachThoaiAudioPlayerProps {
  post: PostItemType;
  onBack?: () => void;
  className?: string;
}

export const BachThoaiAudioPlayer: React.FC<BachThoaiAudioPlayerProps> = ({
  post,
  onBack,
  className = "",
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hasSeekedFromParamRef = useRef(false);

  // Global Audio Store (Atomic selectors)
  const currentTrack = useAudioPlayerStore((s) => s.currentTrack);
  const isGlobalPlaying = useAudioPlayerStore((s) => s.isPlaying);
  const globalCurrentTime = useAudioPlayerStore((s) => s.currentTime);
  const globalDuration = useAudioPlayerStore((s) => s.duration);
  const playbackRate = useAudioPlayerStore((s) => s.playbackRate);
  const isRepeat = useAudioPlayerStore((s) => s.isRepeat);
  const sleepTimer = useAudioPlayerStore((s) => s.sleepTimer);
  const isMiniPlayerVisible = useAudioPlayerStore((s) => s.isMiniPlayerVisible);

  const playTrack = useAudioPlayerStore((s) => s.playTrack);
  const togglePlay = useAudioPlayerStore((s) => s.togglePlay);
  const playNextTrack = useAudioPlayerStore((s) => s.playNextTrack);
  const setNextTrack = useAudioPlayerStore((s) => s.setNextTrack);
  const seek = useAudioPlayerStore((s) => s.seek);
  const setPlaybackRate = useAudioPlayerStore((s) => s.setPlaybackRate);
  const setIsRepeat = useAudioPlayerStore((s) => s.setIsRepeat);
  const setSleepTimer = useAudioPlayerStore((s) => s.setSleepTimer);
  const showMiniPlayer = useAudioPlayerStore((s) => s.showMiniPlayer);

  // Favorites Store
  const isBookmarked = useIsFavorite(post.id);
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);

  // Local UI State
  const [isShuffle, setIsShuffle] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Scrubber Dragging State
  const [isDragging, setIsDragging] = useState(false);
  const [dragProgress, setDragProgress] = useState<number | null>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const dragProgressRef = useRef<number | null>(null);

  // Audio source: prefer post.audio.audioUrl or sample audio
  const audioSource =
    post.audio?.audioUrl ||
    "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";

  // Check if this post is currently active in the persistent store
  const isCurrentActive = currentTrack?.id === post.id;
  const isPlaying = isCurrentActive && isGlobalPlaying;
  const currentTime = isCurrentActive ? globalCurrentTime : 0;
  const duration =
    isCurrentActive && globalDuration > 0
      ? globalDuration
      : post.audio?.duration && post.audio.duration > 0
      ? post.audio.duration
      : 1965; // fallback ~32:45

  // Auto seek if arriving from listening history with ?time=...
  useEffect(() => {
    const timeParam = searchParams.get("time") || searchParams.get("t");
    if (!timeParam || hasSeekedFromParamRef.current) return;

    const parsedTime = parseFloat(timeParam);
    if (!isNaN(parsedTime) && parsedTime > 0) {
      hasSeekedFromParamRef.current = true;
      if (!isCurrentActive) {
        playTrack({
          id: post.id,
          title: post.title,
          slug: post.slug || post.id,
          authorName: post.author?.name || "TT. Thích Minh Niệm",
          categoryName: post.category?.name || "Bạch thoại Phật pháp",
          thumbnailUrl: post.thumbnailUrl || "/images/bach-thoai-phat-phap.png",
          audioUrl: audioSource,
          duration: post.audio?.duration || 1965,
        });
      }
      setTimeout(() => {
        seek(parsedTime);
      }, 200);
    }
  }, [searchParams, isCurrentActive, post, audioSource, playTrack, seek]);

  // Set nextTrack from post.nextPost if available
  useEffect(() => {
    if (post.nextPost && post.nextPost.audioUrl) {
      setNextTrack({
        id: post.nextPost.id,
        title: post.nextPost.title,
        slug: post.nextPost.slug,
        authorName: post.nextPost.authorName || post.author?.name || "TT. Thích Minh Niệm",
        categoryName: post.nextPost.categoryName || post.category?.name || "Bạch thoại Phật pháp",
        categorySlug: post.nextPost.categorySlug || post.category?.slug || "bach-thoai-phat-phap",
        thumbnailUrl: post.nextPost.thumbnailUrl || post.thumbnailUrl || undefined,
        audioUrl: post.nextPost.audioUrl,
        duration: post.nextPost.duration,
      });
    }
  }, [
    post.nextPost,
    post.author?.name,
    post.category?.name,
    post.category?.slug,
    post.thumbnailUrl,
    setNextTrack,
  ]);

  // When playback automatically or manually switches to the next track while viewing this page
  const wasActiveRef = useRef(false);
  useEffect(() => {
    if (isCurrentActive) {
      wasActiveRef.current = true;
    }
  }, [isCurrentActive]);

  useEffect(() => {
    if (
      wasActiveRef.current &&
      currentTrack?.slug &&
      currentTrack.slug !== post.slug &&
      (currentTrack.categorySlug === "bach-thoai-phat-phap" ||
        currentTrack.categoryName?.toLowerCase().includes("bạch thoại"))
    ) {
      wasActiveRef.current = false;
      router.push(`/bach-thoai-phat-phap/${encodeURIComponent(currentTrack.slug)}`);
    }
  }, [
    currentTrack?.slug,
    post.slug,
    currentTrack?.categorySlug,
    currentTrack?.categoryName,
    router,
  ]);

  // Play / Pause toggle
  const handleTogglePlay = () => {
    if (isCurrentActive) {
      togglePlay();
    } else {
      playTrack({
        id: post.id,
        title: post.title,
        slug: post.slug || post.id,
        authorName: post.author?.name || "TT. Thích Minh Niệm",
        categoryName: post.category?.name || "Bạch thoại Phật pháp",
        thumbnailUrl: post.thumbnailUrl || "/images/bach-thoai-phat-phap.png",
        audioUrl: audioSource,
        duration: post.audio?.duration || 1965,
      });
    }
  };

  // Toggle Favorite
  const handleToggleFavorite = () => {
    const isSaved = toggleFavorite({
      id: post.id,
      title: post.title,
      slug: post.slug || post.id,
      authorName: post.author?.name || "TT. Thích Minh Niệm",
      categoryName: post.category?.name || "Bạch thoại Phật pháp",
      thumbnailUrl: post.thumbnailUrl || "/images/lotus-thumb.jpg",
      audioUrl: audioSource,
      duration: post.audio?.duration || 1965,
      type: post.type || "AUDIO",
    });
    setToastMessage(
      isSaved
        ? "Đã lưu vào danh sách yêu thích!"
        : "Đã xóa khỏi danh sách yêu thích!"
    );
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Skip forward / backward
  const handleSkip = (seconds: number) => {
    if (!isCurrentActive) {
      handleTogglePlay();
      return;
    }
    const newTime = Math.min(Math.max(currentTime + seconds, 0), duration);
    seek(newTime);
  };

  const hasPrevEpisode = Boolean(post.prevPost?.slug);
  const hasNextEpisode = Boolean(post.nextPost?.slug);

  const navigateToEpisode = (target?: PostItemType["nextPost"]) => {
    if (!target) return;

    if (target.audioUrl) {
      playTrack({
        id: target.id,
        title: target.title,
        slug: target.slug,
        authorName: target.authorName || post.author?.name || "TT. Thích Minh Niệm",
        categoryName: target.categoryName || post.category?.name || "Bạch thoại Phật pháp",
        categorySlug: target.categorySlug || post.category?.slug || "bach-thoai-phat-phap",
        thumbnailUrl: target.thumbnailUrl || post.thumbnailUrl || undefined,
        audioUrl: target.audioUrl,
        duration: target.duration,
      });
    }

    if (target.slug) {
      router.push(`/post/${target.slug}`);
    }
  };

  // Play Previous / Next Episode (same chapter from API)
  const handlePlayPrev = () => navigateToEpisode(post.prevPost);
  const handlePlayNext = () => navigateToEpisode(post.nextPost);

  // Ensure track is active in store
  const ensureTrackActive = () => {
    if (!isCurrentActive) {
      playTrack({
        id: post.id,
        title: post.title,
        slug: post.slug || post.id,
        authorName: post.author?.name || "TT. Thích Minh Niệm",
        categoryName: post.category?.name || "Bạch thoại Phật pháp",
        thumbnailUrl: post.thumbnailUrl || "/images/bach-thoai-phat-phap.png",
        audioUrl: audioSource,
        duration: post.audio?.duration || 1965,
      });
    }
  };

  // Calculate seek percentage from pointer event clientX
  const getPercentFromClientX = (clientX: number): number => {
    if (!progressBarRef.current) return 0;
    const rect = progressBarRef.current.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    const offsetX = clientX - rect.left;
    return Math.min(Math.max(offsetX / rect.width, 0), 1);
  };

  // Pointer drag events for real-time scrubber movement
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    ensureTrackActive();

    // Capture pointer so mouse/touch can move outside the bar without losing tracking
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if setPointerCapture fails on certain browsers
    }

    const percent = getPercentFromClientX(e.clientX);
    isDraggingRef.current = true;
    dragProgressRef.current = percent;
    setIsDragging(true);
    setDragProgress(percent);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const percent = getPercentFromClientX(e.clientX);
    dragProgressRef.current = percent;
    setDragProgress(percent);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    const finalPercent = dragProgressRef.current !== null ? dragProgressRef.current : getPercentFromClientX(e.clientX);
    isDraggingRef.current = false;
    dragProgressRef.current = null;
    setIsDragging(false);
    setDragProgress(null);

    const targetTime = finalPercent * duration;
    seek(targetTime);
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    isDraggingRef.current = false;
    dragProgressRef.current = null;
    setIsDragging(false);
    setDragProgress(null);
  };

  // Change playback speed
  const cyclePlaybackRate = () => {
    const rates = [1, 1.25, 1.5, 2];
    const currentIndex = rates.indexOf(playbackRate);
    const nextRate = rates[(currentIndex + 1) % rates.length];
    setPlaybackRate(nextRate);
  };

  // Toggle sleep timer
  const cycleSleepTimer = () => {
    const timers = [null, 15, 30, 45, 60];
    const currentIndex = timers.indexOf(sleepTimer);
    const nextTimer = timers[(currentIndex + 1) % timers.length];
    setSleepTimer(nextTimer);
  };

  // Handle share
  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  // Toggle persistent mini player
  const handlePopOutMiniPlayer = () => {
    if (!isCurrentActive) {
      playTrack({
        id: post.id,
        title: post.title,
        slug: post.slug || post.id,
        authorName: post.author?.name || "TT. Thích Minh Niệm",
        categoryName: post.category?.name || "Bạch thoại Phật pháp",
        thumbnailUrl: post.thumbnailUrl || "/images/bach-thoai-phat-phap.png",
        audioUrl: audioSource,
        duration: post.audio?.duration || 1965,
      });
    }
    showMiniPlayer();
  };

  const effectivePercent = isDragging && dragProgress !== null ? dragProgress * 100 : duration > 0 ? (currentTime / duration) * 100 : 0;
  const displayCurrentTime = isDragging && dragProgress !== null ? dragProgress * duration : currentTime;
  const coverImage = post.thumbnailUrl || "/images/bach-thoai-phat-phap.png";
  const subtitle = `${post.category?.name || "Kinh tụng và niệm Phật"} | ${
    post.author?.name || "TT. Thích Minh Niệm"
  }`;

  return (
    <div
      className={`relative w-full rounded-3xl bg-white/95 text-neutral-800 flex flex-col justify-between overflow-hidden shadow-xs border border-[#EDE5D8]/90 select-none min-h-[620px] sm:min-h-[680px] ${className}`}
    >
      {/* Background Soft Warm Light Tint */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#FAF7F0] via-white to-[#FAF4EB]/50 pointer-events-none" />
      <div className="absolute top-0 inset-x-0 h-44 bg-gradient-to-b from-amber-100/35 to-transparent pointer-events-none" />

      {/* Main Container - Full Width & Responsive */}
      <div className="relative z-10 flex w-full flex-1 flex-col justify-between p-5 sm:p-7 md:p-8 lg:p-10">
        {/* Top Header Bar */}
        <header className="flex items-center justify-between w-full max-w-3xl mx-auto pt-1">
          {/* Back Button */}
          <button
            type="button"
            onClick={onBack || (() => router.back())}
            aria-label="Quay lại"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-neutral-600 transition hover:bg-[#FAF4EB] hover:text-amber-800"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          {/* Right Action Icons */}
          <div className="flex items-center gap-2">
            {/* Pop-out / Floating Mini Player button to allow continuous playback */}
            <button
              type="button"
              onClick={handlePopOutMiniPlayer}
              aria-label="Phát thu nhỏ / tiếp tục phát khi đổi trang"
              title="Mở trình phát thu nhỏ (tiếp tục nghe khi đổi trang)"
              className={`flex items-center gap-1.5 px-3 h-10 rounded-xl transition text-xs font-semibold cursor-pointer ${
                isMiniPlayerVisible
                  ? "bg-amber-100/90 text-amber-900 border border-amber-300/80 shadow-2xs"
                  : "text-neutral-600 bg-neutral-100/80 hover:bg-[#FAF4EB] hover:text-amber-800"
              }`}
            >
              <ExternalLink className="h-4 w-4 text-amber-700" />
              <span className="hidden sm:inline">Phát khi chuyển trang</span>
            </button>

            {/* Bookmark Toggle */}
            <button
              type="button"
              onClick={handleToggleFavorite}
              aria-label={isBookmarked ? "Bỏ lưu bài viết" : "Lưu vào yêu thích"}
              title={isBookmarked ? "Bỏ lưu bài viết" : "Lưu vào yêu thích"}
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition cursor-pointer ${
                isBookmarked
                  ? "text-amber-700 bg-amber-50"
                  : "text-neutral-500 hover:bg-[#FAF4EB] hover:text-amber-800"
              }`}
            >
              <Bookmark
                className={`h-5 w-5 ${isBookmarked ? "fill-amber-600 text-amber-600" : ""}`}
              />
            </button>

            {/* Share */}
            <button
              type="button"
              onClick={handleShare}
              aria-label="Chia sẻ"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-neutral-500 transition hover:bg-[#FAF4EB] hover:text-amber-800"
            >
              <Share2 className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Center Artwork Cover Card */}
        <div className="my-auto py-6 sm:py-8 flex flex-col items-center w-full">
          <div className="relative w-full max-w-sm sm:max-w-md md:max-w-lg aspect-[16/9] overflow-hidden rounded-2xl sm:rounded-3xl border border-amber-900/10 bg-amber-50 shadow-xl transition-all duration-300">
            <img
              src={coverImage}
              alt={post.title}
              className="h-full w-full object-cover object-center"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/images/bach-thoai-phat-phap.png";
              }}
            />
            {/* Subtle inner ring */}
            <div className="absolute inset-0 rounded-2xl sm:rounded-3xl ring-1 ring-inset ring-black/5 pointer-events-none" />
          </div>

          {/* Title & Subtitle */}
          <div className="mt-6 sm:mt-7 w-full max-w-xl text-center px-4 space-y-1.5">
            <h1
              className="text-xl sm:text-2xl md:text-3xl font-bold text-neutral-900 tracking-wide line-clamp-2 leading-snug"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {post.title}
            </h1>
            <p className="text-xs sm:text-sm md:text-base text-neutral-500 font-medium line-clamp-1">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Player Controls & Scrubber Section - Spans Full Responsive Width */}
        <div className="w-full max-w-2xl mx-auto space-y-6 pb-2">
          {/* Progress Bar & Timestamps */}
          <div className="space-y-2">
            {/* Track Bar with Pointer Drag Support */}
            <div
              ref={progressBarRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              className="group relative w-full cursor-pointer touch-none select-none py-3 -my-3 flex items-center"
            >
              {/* Background Full Track Bar */}
              <div
                className={`relative w-full rounded-full bg-neutral-200/80 transition-all ${
                  isDragging ? "h-2.5" : "h-2 group-hover:h-2.5"
                }`}
              >
                {/* Active Progress Fill */}
                <div
                  className={`h-full rounded-full bg-[#B86E0E] ${
                    isDragging ? "transition-none" : "transition-all duration-75"
                  }`}
                  style={{ width: `${effectivePercent}%` }}
                />
              </div>

              {/* Thumb Scrubber - Placed directly in flex container to ensure exact vertical centering */}
              <div
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-[#B86E0E] ring-2 ring-white shadow-md pointer-events-none transition-transform ${
                  isDragging ? "scale-125" : "group-hover:scale-125"
                }`}
                style={{
                  left: `${effectivePercent}%`,
                }}
              />
            </div>

            {/* Timestamps */}
            <div className="flex items-center justify-between text-xs sm:text-sm text-neutral-400 font-medium">
              <span>{formatTime(displayCurrentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Main Audio Controls Row */}
          <div className="flex items-center justify-between sm:justify-center sm:gap-8 md:gap-12 px-2 sm:px-6">
            {/* Shuffle Toggle */}
            <button
              type="button"
              onClick={() => setIsShuffle((prev) => !prev)}
              aria-label="Phát ngẫu nhiên"
              className={`p-2.5 rounded-xl transition ${
                isShuffle ? "text-amber-700 bg-amber-50" : "text-neutral-400 hover:text-amber-800"
              }`}
            >
              <Shuffle className="h-5 w-5" />
            </button>

            {/* Previous Episode */}
            <button
              type="button"
              onClick={handlePlayPrev}
              disabled={!hasPrevEpisode}
              aria-label="Tập trước đó"
              title={hasPrevEpisode ? "Quay về tập trước đó" : "Đây là tập đầu tiên trong chap"}
              className={`p-2.5 rounded-xl transition ${
                hasPrevEpisode
                  ? "text-neutral-600 hover:text-amber-800 active:scale-95 cursor-pointer"
                  : "text-neutral-300 opacity-40 cursor-not-allowed"
              }`}
            >
              <SkipBack className="h-5 w-5" />
            </button>

            {/* Replay -15s Button */}
            <button
              type="button"
              onClick={() => handleSkip(-15)}
              aria-label="Lùi 15 giây"
              className="group relative flex h-11 w-11 cursor-pointer items-center justify-center text-neutral-700 transition hover:text-amber-800 active:scale-95"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-7 w-7 sm:h-8 sm:w-8"
                fill="none"
              >
                <path
                  d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M3 3v5h5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <text
                  x="12"
                  y="12.8"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="currentColor"
                  fontSize="7.5"
                  fontWeight="700"
                  className="select-none font-sans"
                >
                  15
                </text>
              </svg>
            </button>

            {/* Big Golden Play/Pause Button */}
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? "Tạm dừng" : "Phát bài giảng"}
              className="flex h-16 w-16 sm:h-18 sm:w-18 items-center justify-center rounded-[24px] bg-[#B86E0E] text-white shadow-lg transition-all hover:bg-[#A05C08] hover:scale-105 active:scale-95 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="h-7 w-7 fill-current stroke-none" />
              ) : (
                <Play className="ml-1 h-7 w-7 fill-current stroke-none" />
              )}
            </button>

            {/* Forward +15s Button */}
            <button
              type="button"
              onClick={() => handleSkip(15)}
              aria-label="Tua tới 15 giây"
              className="group relative flex h-11 w-11 cursor-pointer items-center justify-center text-neutral-700 transition hover:text-amber-800 active:scale-95"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-7 w-7 sm:h-8 sm:w-8"
                fill="none"
              >
                <path
                  d="M21 12a9 9 0 1 1-9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M21 3v5h-5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <text
                  x="12"
                  y="12.8"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="currentColor"
                  fontSize="7.5"
                  fontWeight="700"
                  className="select-none font-sans"
                >
                  15
                </text>
              </svg>
            </button>

            {/* Next Episode */}
            <button
              type="button"
              onClick={handlePlayNext}
              disabled={!hasNextEpisode}
              aria-label="Tập tiếp theo"
              title={hasNextEpisode ? "Qua tập tiếp theo" : "Đã là tập cuối cùng trong chap"}
              className={`p-2.5 rounded-xl transition ${
                hasNextEpisode
                  ? "text-neutral-600 hover:text-amber-800 active:scale-95 cursor-pointer"
                  : "text-neutral-300 opacity-40 cursor-not-allowed"
              }`}
            >
              <SkipForward className="h-5 w-5" />
            </button>
          </div>

          {/* Bottom Secondary Controls Row (NO download button as requested) */}
          <div className="flex items-center justify-around sm:justify-center sm:gap-16 border-t border-[#EDE5D8]/80 pt-5 text-xs text-neutral-500">
            {/* Speed Control */}
            <button
              type="button"
              onClick={cyclePlaybackRate}
              className="flex flex-col items-center gap-1 transition hover:text-amber-800"
            >
              <span className="text-sm font-bold text-neutral-800">
                {playbackRate}x
              </span>
              <span className="text-[11px] text-neutral-500">Tốc độ</span>
            </button>

            {/* Sleep Timer */}
            <button
              type="button"
              onClick={cycleSleepTimer}
              className={`flex flex-col items-center gap-1 transition hover:text-amber-800 ${
                sleepTimer ? "text-amber-700 font-semibold" : ""
              }`}
            >
              <Clock className="h-5 w-5 text-neutral-600" />
              <span className="text-[11px]">
                {sleepTimer ? `${sleepTimer}p` : "Hẹn giờ"}
              </span>
            </button>

            {/* Repeat Toggle */}
            <button
              type="button"
              onClick={() => setIsRepeat(!isRepeat)}
              className={`flex flex-col items-center gap-1 transition hover:text-amber-800 ${
                isRepeat ? "text-amber-700 font-semibold" : ""
              }`}
            >
              <Repeat
                className={`h-5 w-5 ${
                  isRepeat ? "text-amber-700" : "text-neutral-600"
                }`}
              />
              <span className="text-[11px]">Lặp lại</span>
            </button>
          </div>
        </div>


        {/* Toast Alert */}
        {(isCopied || toastMessage) && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-neutral-900/90 text-white border border-neutral-700 px-4 py-2 text-xs font-semibold shadow-xl backdrop-blur-md z-50 animate-in fade-in slide-in-from-bottom-2">
            {toastMessage || "Đã sao chép liên kết bài giảng!"}
          </div>
        )}
      </div>
    </div>
  );
};
