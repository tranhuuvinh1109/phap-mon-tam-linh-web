"use client";

import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
  X,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { NiemKinhStepImageItem } from "@/app/admin/post/types";

type FullscreenElement = HTMLDivElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

const getNativeFullscreenElement = (): Element | null => {
  if (typeof document === "undefined") return null;
  const doc = document as FullscreenDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
};

interface NiemKinhImageViewerModalProps {
  isOpen: boolean;
  title: string;
  stepTitle?: string;
  images: NiemKinhStepImageItem[];
  initialIndex?: number;
  onClose: () => void;
}

export const NiemKinhImageViewerModal: React.FC<
  NiemKinhImageViewerModalProps
> = ({
  isOpen,
  title,
  stepTitle,
  images,
  initialIndex = 0,
  onClose,
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [loadedMap, setLoadedMap] = useState<Record<string, boolean>>({});
  const [errorMap, setErrorMap] = useState<Record<string, boolean>>({});
  const [retryMap, setRetryMap] = useState<Record<string, number>>({});
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isCssFullscreen, setIsCssFullscreen] = useState(false);

  const isFullscreen = isNativeFullscreen || isCssFullscreen;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const imagesLengthRef = useRef<number>(images.length);
  imagesLengthRef.current = images.length;
  const isCssFullscreenRef = useRef(false);
  isCssFullscreenRef.current = isCssFullscreen;

  useEffect(() => {
    if (!isOpen) return;
    const clampedIndex =
      images.length > 0
        ? Math.min(Math.max(0, initialIndex), images.length - 1)
        : 0;
    setCurrentIndex(clampedIndex);
    setLoadedMap({});
    setErrorMap({});
    setRetryMap({});
  }, [isOpen, initialIndex, images]);

  useEffect(() => {
    if (!isOpen) {
      setIsNativeFullscreen(false);
      setIsCssFullscreen(false);
      return;
    }

    const handleFullscreenChange = () => {
      const fsEl = getNativeFullscreenElement();
      setIsNativeFullscreen(Boolean(fsEl && fsEl === stageRef.current));
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange
      );
      const doc = document as FullscreenDocument;
      if (getNativeFullscreenElement() === stageRef.current) {
        if (doc.exitFullscreen) {
          void doc.exitFullscreen().catch(() => {});
        } else if (doc.webkitExitFullscreen) {
          void doc.webkitExitFullscreen();
        }
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (getNativeFullscreenElement()) {
          return;
        }
        if (isCssFullscreenRef.current) {
          e.preventDefault();
          e.stopImmediatePropagation();
          setIsCssFullscreen(false);
          return;
        }
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
        return;
      }

      if (imagesLengthRef.current > 1) {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          setCurrentIndex((prev) =>
            prev > 0 ? prev - 1 : imagesLengthRef.current - 1
          );
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          setCurrentIndex((prev) =>
            prev < imagesLengthRef.current - 1 ? prev + 1 : 0
          );
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isOpen, onClose]);

  if (!isOpen || images.length === 0 || typeof document === "undefined") {
    return null;
  }

  const activeImage = images[currentIndex] || images[0];
  const hasMultiple = images.length > 1;
  const activeKey = activeImage.id || `${currentIndex}`;
  const retryCount = retryMap[activeKey] || 0;
  const isLoaded = Boolean(loadedMap[activeKey]);
  const hasError = Boolean(errorMap[activeKey]);
  const imageSrc =
    retryCount > 0
      ? `${activeImage.url}${activeImage.url.includes("?") ? "&" : "?"}retry=${retryCount}`
      : activeImage.url;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!hasMultiple) return;
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!hasMultiple || touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const diff = endX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (Math.abs(diff) >= 40) {
      if (diff > 0) {
        handlePrev();
      } else {
        handleNext();
      }
    }
  };

  const handleRetryImage = () => {
    setLoadedMap((prev) => ({ ...prev, [activeKey]: false }));
    setErrorMap((prev) => ({ ...prev, [activeKey]: false }));
    setRetryMap((prev) => ({ ...prev, [activeKey]: (prev[activeKey] || 0) + 1 }));
  };

  const handleEnterFullscreen = async () => {
    const el = stageRef.current as FullscreenElement | null;
    if (!el) {
      setIsCssFullscreen(true);
      return;
    }

    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
        return;
      }
      if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
        return;
      }
    } catch {
      // Fallback to CSS full-viewport mode below
    }

    setIsCssFullscreen(true);
  };

  const handleExitFullscreen = async () => {
    setIsCssFullscreen(false);
    const doc = document as FullscreenDocument;
    if (!getNativeFullscreenElement()) return;

    try {
      if (doc.exitFullscreen) {
        await doc.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen();
      }
    } catch {
      // Ignore exit errors
    }
  };

  const handleToggleFullscreen = () => {
    if (isFullscreen) {
      void handleExitFullscreen();
    } else {
      void handleEnterFullscreen();
    }
  };

  const modalNode = (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Dimmed Backdrop */}
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs transition-opacity animate-in fade-in duration-150"
        onClick={onClose}
      />

      {/* Centered Compact Dialog Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex h-[88dvh] max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#EDE5D8] bg-white shadow-2xl animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#EDE5D8] bg-[#FAF7F0] px-4 sm:px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-200 bg-amber-100 text-amber-800">
              <BookOpen className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3
                className="text-sm sm:text-base font-bold text-neutral-900 truncate"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                {title}
              </h3>
              {stepTitle && (
                <p className="text-[11px] text-neutral-500 truncate">
                  {stepTitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasMultiple && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                {currentIndex + 1} / {images.length}
              </span>
            )}
            {!hasError && (
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={
                  isFullscreen ? "Thoát toàn màn hình" : "Xem toàn màn hình"
                }
                title={
                  isFullscreen ? "Thoát toàn màn hình" : "Xem toàn màn hình"
                }
                className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-200/60 hover:text-amber-800 transition cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa sổ"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-200/60 hover:text-neutral-700 transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-hidden bg-[#FDFBF7] px-1.5 py-3 sm:p-5">
          {/* Image Stage Row */}
          <div className="flex min-h-0 w-full flex-1 items-center gap-1 sm:gap-2">
            {hasMultiple && (
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Ảnh trước"
                className="flex shrink-0 items-center justify-center px-0.5 py-3 sm:px-1.5 text-neutral-500 hover:text-amber-800 active:scale-90 transition cursor-pointer"
              >
                <ChevronLeft className="h-6 w-6 sm:h-7 sm:w-7" />
              </button>
            )}

            {/* Image Stage */}
            <div
              ref={stageRef}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className={
                isNativeFullscreen
                  ? "relative flex h-full w-full flex-col overflow-hidden bg-black p-3 sm:p-5"
                  : isCssFullscreen
                    ? "fixed inset-0 z-[90] flex h-dvh w-screen flex-col overflow-hidden bg-black p-3 sm:p-5"
                    : "relative flex h-full min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden rounded-xl border border-[#EDE5D8] bg-white p-2 sm:p-3"
              }
            >
              {isFullscreen && (
                <div className="flex shrink-0 items-center justify-between gap-3 pb-2 text-white">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs sm:text-sm font-medium truncate">
                      {title}
                    </span>
                    {hasMultiple && (
                      <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-white">
                        {currentIndex + 1} / {images.length}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleExitFullscreen()}
                    aria-label="Thoát toàn màn hình"
                    title="Thoát toàn màn hình"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
                  >
                    <Minimize2 className="h-4 w-4" />
                  </button>
                </div>
              )}

              <div className="relative flex h-full min-h-0 w-full flex-1 items-center justify-center gap-1 sm:gap-3 overflow-hidden">
                {isFullscreen && hasMultiple && (
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Ảnh trước"
                    className="flex shrink-0 items-center justify-center px-0.5 py-3 sm:px-1.5 text-white/75 hover:text-white active:scale-90 transition cursor-pointer"
                  >
                    <ChevronLeft className="h-6 w-6 sm:h-8 sm:w-8" />
                  </button>
                )}

                <div className="relative flex h-full min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden">
                  {!isLoaded && !hasError && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="flex items-center gap-2 rounded-full bg-neutral-900/75 px-3 py-1.5 text-xs text-white">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-300" />
                        <span>Đang tải ảnh...</span>
                      </div>
                    </div>
                  )}

                  {hasError ? (
                    <div className="flex flex-col items-center justify-center gap-2.5 py-8 text-center">
                      <p
                        className={`text-xs sm:text-sm ${
                          isFullscreen ? "text-white/80" : "text-neutral-600"
                        }`}
                      >
                        Không thể tải hình ảnh này. Vui lòng thử lại.
                      </p>
                      <button
                        type="button"
                        onClick={handleRetryImage}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 transition cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Thử tải lại</span>
                      </button>
                    </div>
                  ) : (
                    <img
                      key={`${activeKey}-${retryCount}`}
                      src={imageSrc}
                      alt={
                        activeImage.caption ||
                        `${title} - Ảnh ${currentIndex + 1}`
                      }
                      onLoad={() => {
                        setLoadedMap((prev) => ({
                          ...prev,
                          [activeKey]: true,
                        }));
                        setErrorMap((prev) => ({
                          ...prev,
                          [activeKey]: false,
                        }));
                      }}
                      onError={() => {
                        setLoadedMap((prev) => ({
                          ...prev,
                          [activeKey]: true,
                        }));
                        setErrorMap((prev) => ({
                          ...prev,
                          [activeKey]: true,
                        }));
                      }}
                      className={`block h-auto max-h-full w-auto max-w-full object-contain transition-opacity duration-200 select-none ${
                        isFullscreen ? "rounded-none" : "rounded-lg"
                      } ${isLoaded ? "opacity-100" : "opacity-0"}`}
                      draggable={false}
                    />
                  )}
                </div>

                {isFullscreen && hasMultiple && (
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Ảnh tiếp theo"
                    className="flex shrink-0 items-center justify-center px-0.5 py-3 sm:px-1.5 text-white/75 hover:text-white active:scale-90 transition cursor-pointer"
                  >
                    <ChevronRight className="h-6 w-6 sm:h-8 sm:w-8" />
                  </button>
                )}
              </div>

              {isFullscreen && activeImage.caption && (
                <p className="shrink-0 pt-2 text-center text-xs sm:text-sm text-white/85">
                  {activeImage.caption}
                </p>
              )}
            </div>

            {hasMultiple && (
              <button
                type="button"
                onClick={handleNext}
                aria-label="Ảnh tiếp theo"
                className="flex shrink-0 items-center justify-center px-0.5 py-3 sm:px-1.5 text-neutral-500 hover:text-amber-800 active:scale-90 transition cursor-pointer"
              >
                <ChevronRight className="h-6 w-6 sm:h-7 sm:w-7" />
              </button>
            )}
          </div>

          {/* Caption */}
          {activeImage.caption && (
            <p className="shrink-0 max-h-16 overflow-y-auto text-center text-xs sm:text-sm text-neutral-700 px-2">
              {activeImage.caption}
            </p>
          )}

          {/* Compact Thumbnail Strip */}
          {hasMultiple && (
            <div className="flex shrink-0 w-full items-center justify-start sm:justify-center gap-2 overflow-x-auto pt-1 pb-0.5">
              {images.map((img, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition cursor-pointer ${
                      isActive
                        ? "border-amber-600 ring-2 ring-amber-500/30"
                        : "border-[#EDE5D8] opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={`Ảnh ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between border-t border-[#EDE5D8] bg-white px-4 sm:px-5 py-3">
          <span className="text-[11px] text-neutral-500">
            {hasMultiple ? "Vuốt hoặc dùng mũi tên để chuyển ảnh" : ""}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-neutral-200 bg-white px-4 py-1.5 text-xs sm:text-sm font-semibold text-neutral-700 hover:bg-neutral-50 transition cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
};
