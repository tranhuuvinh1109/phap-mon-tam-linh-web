"use client";

import {
  AlertCircle,
  CheckCircle2,
  FileAudio,
  Loader2,
  Music,
  RotateCcw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";

import { formatTime, getAudioDuration } from "@/lib/utils";

interface AudioUploadProps {
  audioFile: File | null;
  duration?: number | null;
  existingAudioUrl?: string | null;
  existingDuration?: number | null;
  existingFileSize?: number | null;
  submitActionLabel?: string;
  error?: string | null;
  isUploading?: boolean;
  uploadProgress?: number;
  isUploadSuccess?: boolean;
  audioKey?: string | null;
  onChange: (file: File | null) => void;
  onDurationChange?: (duration: number | null) => void;
}

export const MAX_AUDIO_FILE_SIZE_BYTES = 30 * 1024 * 1024; // 30 MB

export const extractAudioDisplayName = (url: string): string => {
  try {
    const cleanPath = url.split("?")[0];
    const rawSegment = decodeURIComponent(cleanPath.split("/").pop() || "");
    return rawSegment || "Tệp âm thanh hiện tại.mp3";
  } catch {
    return "Tệp âm thanh hiện tại.mp3";
  }
};

export const validateMp3AudioFile = (
  file: Pick<File, "name" | "type" | "size">
): string | null => {
  const isMp3 =
    file.type === "audio/mpeg" ||
    file.type === "audio/mp3" ||
    file.name.toLowerCase().endsWith(".mp3");

  if (!isMp3) {
    return "Chỉ chấp nhận tệp âm thanh định dạng .mp3 (Only MP3 files are allowed).";
  }

  if (file.size > MAX_AUDIO_FILE_SIZE_BYTES) {
    return "Dung lượng tệp MP3 phải nhỏ hơn 30 MB (File size must be smaller than 30 MB).";
  }

  return null;
};

export const AudioUpload: React.FC<AudioUploadProps> = ({
  audioFile,
  duration,
  existingAudioUrl,
  existingDuration,
  existingFileSize,
  submitActionLabel = "Tạo bài viết",
  error: externalError,
  isUploading = false,
  uploadProgress = 0,
  isUploadSuccess = false,
  audioKey,
  onChange,
  onDurationChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [internalError, setInternalError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!audioFile) {
      setAudioPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(audioFile);
    setAudioPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [audioFile]);

  const validateAndSelectFile = (file: File) => {
    setInternalError(null);

    const validationError = validateMp3AudioFile(file);
    if (validationError) {
      setInternalError(validationError);
      return;
    }

    // Save to form state (Do NOT upload automatically, wait for submit)
    onChange(file);

    // Extract audio duration
    getAudioDuration(file).then((dur) => {
      onDurationChange?.(dur);
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      validateAndSelectFile(files[0]);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      validateAndSelectFile(files[0]);
    }
  };

  const handleRemove = () => {
    onChange(null);
    onDurationChange?.(existingDuration ?? null);
    setInternalError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const formatFileSize = (bytes: number): string => {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const activeError = internalError || externalError;
  const trimmedExistingUrl = existingAudioUrl?.trim() || "";
  const hasExistingAudio = Boolean(trimmedExistingUrl);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <label className="block text-xs sm:text-sm font-semibold text-neutral-800">
          Tệp âm thanh (Audio MP3) <span className="text-amber-700">*</span>
        </label>
        <span className="text-[11px] sm:text-xs font-medium text-neutral-400">
          Định dạng: .mp3 • Tối đa: 30 MB • Tải lên R2 khi bấm {submitActionLabel}
        </span>
      </div>

      {audioFile ? (
        <div className="rounded-2xl border border-amber-300/90 bg-amber-50/50 p-4 transition-all space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="rounded-xl bg-amber-600/10 p-2.5 text-amber-700 shrink-0">
                <FileAudio className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p
                    className="truncate text-sm font-semibold text-neutral-900"
                    title={audioFile.name}
                  >
                    {audioFile.name}
                  </p>
                  {hasExistingAudio && (
                    <span className="inline-flex items-center rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[11px] font-semibold text-amber-900 shrink-0">
                      Tệp MP3 mới thay thế
                    </span>
                  )}
                </div>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {duration && duration > 0
                    ? `Thời lượng: ${formatTime(duration)} • `
                    : ""}
                  {formatFileSize(audioFile.size)} • audio/mpeg
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="rounded-xl border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 shadow-2xs hover:bg-neutral-50 transition cursor-pointer disabled:opacity-50"
              >
                Đổi tệp
              </button>

              {hasExistingAudio ? (
                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={isUploading}
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100/60 transition-colors cursor-pointer disabled:opacity-50"
                  title="Huỷ tệp mới và giữ lại tệp MP3 hiện tại"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Giữ file cũ</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={isUploading}
                  className="rounded-xl p-2 text-neutral-400 hover:bg-red-50 hover:text-red-600 transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
                  title="Xóa tệp âm thanh"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* R2 Upload Progress Bar (displayed during form submission) */}
          {isUploading && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs text-amber-900">
                <span className="flex items-center gap-1.5 font-medium">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" />
                  <span>Đang tải tệp MP3 lên Cloudflare R2...</span>
                </span>
                <span className="font-semibold font-mono">{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-amber-200/60">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-amber-600 transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Upload Status / Success Badge */}
          {isUploadSuccess ? (
            <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-2 text-xs text-emerald-800">
              <span className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Đã lưu trữ an toàn trên bộ nhớ</span>
              </span>
              {audioKey && (
                <span className="max-w-[180px] truncate text-[11px] text-emerald-700/80 font-mono">
                  {audioKey}
                </span>
              )}
            </div>
          ) : (
            !isUploading && (
              <p className="text-xs text-neutral-500 italic">
                * Tệp MP3 mới sẽ được tải lên Cloudflare R2 (thư mục{" "}
                <code className="rounded bg-amber-100/80 px-1 py-0.5 font-mono text-[11px] not-italic text-amber-900">
                  mp3/
                </code>
                ) khi bạn bấm nút &quot;{submitActionLabel}&quot;.
              </p>
            )
          )}

          {/* HTML5 Audio Player Preview */}
          {audioPreviewUrl && (
            <div className="pt-2 border-t border-amber-200/60">
              <audio
                key={audioPreviewUrl}
                controls
                src={audioPreviewUrl}
                className="w-full h-9 rounded-lg"
              >
                Trình duyệt của bạn không hỗ trợ phát audio.
              </audio>
            </div>
          )}
        </div>
      ) : hasExistingAudio ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`rounded-2xl border p-4 transition-all space-y-3 ${
            isDragging
              ? "border-amber-500 bg-amber-50/60"
              : "border-emerald-200/90 bg-emerald-50/30"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="rounded-xl bg-emerald-600/10 p-2.5 text-emerald-700 shrink-0">
                <FileAudio className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className="truncate text-sm font-semibold text-neutral-900"
                  title={extractAudioDisplayName(trimmedExistingUrl)}
                >
                  {extractAudioDisplayName(trimmedExistingUrl)}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 mt-0.5">
                  {existingDuration && existingDuration > 0 ? (
                    <span>Thời lượng: {formatTime(existingDuration)}</span>
                  ) : null}
                  {existingFileSize && existingFileSize > 0 ? (
                    <span>• {formatFileSize(existingFileSize)}</span>
                  ) : null}
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" /> Đang lưu trên R2
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 shadow-2xs hover:bg-amber-50 transition cursor-pointer shrink-0 disabled:opacity-50"
            >
              <UploadCloud className="h-4 w-4 text-amber-700" />
              <span>Thay thế file MP3</span>
            </button>
          </div>

          <div className="pt-2 border-t border-emerald-200/60 space-y-1.5">
            <audio
              key={trimmedExistingUrl}
              controls
              preload="metadata"
              src={trimmedExistingUrl}
              className="w-full h-9 rounded-lg"
            >
              Trình duyệt của bạn không hỗ trợ phát audio.
            </audio>
            <p className="text-[11px] text-neutral-500">
              Kéo thả tệp .mp3 mới vào khung này hoặc bấm &quot;Thay thế file MP3&quot; để cập nhật tệp âm thanh (tối đa 30 MB).
            </p>
          </div>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 transition-all cursor-pointer ${
            activeError
              ? "border-red-300 bg-red-50/30"
              : isDragging
              ? "border-amber-500 bg-amber-50/50"
              : "border-neutral-300 hover:border-amber-500/60 bg-neutral-50/50 hover:bg-amber-50/20"
          }`}
        >
          <div className="rounded-full bg-amber-100 p-3 text-amber-800">
            <Music className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-medium text-neutral-800">
            Kéo thả tệp âm thanh vào đây, hoặc{" "}
            <span className="text-amber-700 underline">chọn tệp từ máy</span>
          </p>
          <p className="mt-1 text-xs text-neutral-400">
            Chỉ chấp nhận tệp .mp3, dung lượng tối đa 30 MB
          </p>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".mp3, audio/mpeg"
        onChange={handleFileChange}
        className="hidden"
      />

      {activeError && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{activeError}</span>
        </p>
      )}
    </div>
  );
};
