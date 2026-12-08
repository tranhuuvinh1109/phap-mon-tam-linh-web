"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Save,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";

import { uploadFile } from "@/api/file";
import { Button } from "@/components/ui";
import {
  buildPublicR2ImageUrl,
  type NiemKinhStepImageButton,
  type NiemKinhStepImageItem,
} from "../../types/niem-kinh.type";

interface StepImageButtonModalProps {
  isOpen: boolean;
  stepTitle?: string;
  initialButton?: NiemKinhStepImageButton | null;
  onClose: () => void;
  onSave: (button: NiemKinhStepImageButton) => void;
  onDelete?: (buttonId: string) => void;
}

interface EditableImageItem {
  id: string;
  url: string;
  key?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  caption: string;
  file?: File;
  isLocalBlob?: boolean;
}

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
const TITLE_SUGGESTIONS = [
  "Mở để xem kinh",
  "Xem hình hướng dẫn",
  "Xem bản mẫu",
];

function createUniqueId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const StepImageButtonModal: React.FC<StepImageButtonModalProps> = ({
  isOpen,
  stepTitle,
  initialButton,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState("");
  const [items, setItems] = useState<EditableImageItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState<string | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const createdBlobUrlsRef = useRef<Set<string>>(new Set());
  const isSavingRef = useRef(false);

  const revokeAllTrackedBlobs = () => {
    createdBlobUrlsRef.current.forEach((blobUrl) => {
      try {
        URL.revokeObjectURL(blobUrl);
      } catch {
        // Ignore cleanup errors
      }
    });
    createdBlobUrlsRef.current.clear();
  };

  useEffect(() => {
    if (!isOpen) return;

    setTitle(initialButton?.title || "");
    setItems(
      (initialButton?.images || []).map((img, idx) => ({
        id: img.id || `img-${idx + 1}`,
        url: img.url,
        key: img.key,
        fileName: img.fileName,
        fileSize: img.fileSize,
        mimeType: img.mimeType,
        caption: img.caption || "",
        isLocalBlob: false,
      }))
    );
    setErrorMsg(null);
    setUploadProgressText(null);
    setIsSaving(false);
    isSavingRef.current = false;

    return () => {
      revokeAllTrackedBlobs();
    };
  }, [isOpen, initialButton]);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!isSavingRef.current) {
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  const processFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const validItems: EditableImageItem[] = [];
    const rejectedMessages: string[] = [];

    incoming.forEach((file) => {
      if (!file.type.startsWith("image/")) {
        rejectedMessages.push(`"${file.name}" không phải định dạng hình ảnh.`);
        return;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        rejectedMessages.push(`"${file.name}" vượt quá dung lượng tối đa 10 MB.`);
        return;
      }

      const blobUrl = URL.createObjectURL(file);
      createdBlobUrlsRef.current.add(blobUrl);

      validItems.push({
        id: createUniqueId("img"),
        url: blobUrl,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || "image/jpeg",
        caption: "",
        file,
        isLocalBlob: true,
      });
    });

    if (rejectedMessages.length > 0) {
      const msg = rejectedMessages.join(" ");
      setErrorMsg(msg);
      toast.error(msg);
    } else {
      setErrorMsg(null);
    }

    if (validItems.length > 0) {
      setItems((prev) => [...prev, ...validItems]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(e.target.files);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (isSaving) return;
    if (e.dataTransfer.files?.length) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const temp = next[targetIdx];
      next[targetIdx] = next[index];
      next[index] = temp;
      return next;
    });
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.isLocalBlob && target.url) {
        try {
          URL.revokeObjectURL(target.url);
        } catch {
          // Ignore
        }
        createdBlobUrlsRef.current.delete(target.url);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleUpdateCaption = (id: string, caption: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, caption } : item))
    );
  };

  const handleSaveClick = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setErrorMsg("Vui lòng nhập tiêu đề hiển thị cho nút.");
      return;
    }
    if (items.length === 0) {
      setErrorMsg("Vui lòng chọn ít nhất 1 hình ảnh đính kèm.");
      return;
    }

    setErrorMsg(null);
    setIsSaving(true);
    isSavingRef.current = true;

    const pendingItems = items.filter((item) => Boolean(item.file));
    let completedCount = 0;

    if (pendingItems.length > 0) {
      setUploadProgressText(
        `Đang tải 0/${pendingItems.length} hình ảnh lên máy chủ...`
      );
    }

    try {
      const uploadedImages: NiemKinhStepImageItem[] = await Promise.all(
        items.map(async (item) => {
          if (!item.file) {
            return {
              id: item.id,
              url: buildPublicR2ImageUrl(item.url, item.key),
              ...(item.fileName ? { fileName: item.fileName } : {}),
              ...(typeof item.fileSize === "number"
                ? { fileSize: item.fileSize }
                : {}),
              ...(item.mimeType ? { mimeType: item.mimeType } : {}),
              ...(item.caption.trim() ? { caption: item.caption.trim() } : {}),
            };
          }

          const res = await uploadFile(item.file, undefined, "image");
          completedCount += 1;
          setUploadProgressText(
            `Đang tải ${completedCount}/${pendingItems.length} hình ảnh lên máy chủ...`
          );

          return {
            id: item.id,
            url: buildPublicR2ImageUrl(res.url, res.key),
            fileName: res.fileName || item.fileName,
            fileSize: res.fileSize || item.fileSize,
            mimeType: res.mimeType || item.mimeType,
            ...(item.caption.trim() ? { caption: item.caption.trim() } : {}),
          };
        })
      );

      const savedButton: NiemKinhStepImageButton = {
        id: initialButton?.id || createUniqueId("btn"),
        title: trimmedTitle,
        images: uploadedImages,
      };

      revokeAllTrackedBlobs();
      onSave(savedButton);
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ||
        (err as Error)?.message ||
        "Không thể tải hình ảnh lên máy chủ. Vui lòng thử lại.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
      isSavingRef.current = false;
      setUploadProgressText(null);
    }
  };

  const handleDeleteClick = () => {
    if (!initialButton || !onDelete || isSaving) return;
    revokeAllTrackedBlobs();
    onDelete(initialButton.id);
    onClose();
  };

  const isEditing = Boolean(initialButton);

  const modalContent = (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="step-image-button-modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-in fade-in duration-150"
        onClick={() => {
          if (!isSaving) onClose();
        }}
      />

      {/* Dialog Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#EDE5D8] bg-white shadow-2xl animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EDE5D8] bg-[#FAF7F0] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-100 text-amber-800">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="step-image-button-modal-title"
                className="text-base sm:text-lg font-bold text-neutral-900 truncate"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                {isEditing ? "Chỉnh sửa file chi tiết" : "Thêm file chi tiết"}
                {stepTitle ? ` (${stepTitle})` : ""}
              </h3>
              <p className="text-xs text-neutral-500">
                Đặt nội dung nút bấm và tải lên 1 hoặc nhiều hình ảnh đính kèm
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="rounded-xl p-2 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-40 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Error alert */}
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs sm:text-sm text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Button Title Field */}
          <div className="space-y-2">
            <label
              htmlFor="step-image-btn-title-input"
              className="block text-xs sm:text-sm font-semibold text-neutral-800"
            >
              Tiêu đề nút hiển thị cho người dùng{" "}
              <span className="text-amber-700">*</span>
            </label>
            <input
              id="step-image-btn-title-input"
              type="text"
              value={title}
              disabled={isSaving}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                }
              }}
              placeholder="Ví dụ: Mở để xem kinh"
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 disabled:bg-neutral-100"
            />
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] text-neutral-500 mr-1">
                Gợi ý nhanh:
              </span>
              {TITLE_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={isSaving}
                  onClick={() => {
                    setTitle(suggestion);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  className="rounded-full border border-amber-200 bg-amber-50/80 px-2.5 py-0.5 text-[11px] font-medium text-amber-900 hover:bg-amber-100 transition cursor-pointer disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          {/* Multi-image Dropzone */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs sm:text-sm font-semibold text-neutral-800">
                Hình ảnh đính kèm <span className="text-amber-700">*</span>
              </label>
              <span className="text-[11px] text-neutral-500">
                Hỗ trợ chọn nhiều ảnh (PNG, JPG, WebP • tối đa 10 MB/ảnh)
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!isSaving) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => {
                if (!isSaving) fileInputRef.current?.click();
              }}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-all cursor-pointer ${
                isDragging
                  ? "border-amber-500 bg-amber-50/70"
                  : "border-neutral-300 bg-neutral-50/60 hover:border-amber-500/70 hover:bg-amber-50/30"
              } ${isSaving ? "pointer-events-none opacity-60" : ""}`}
            >
              <div className="rounded-full bg-amber-100 p-2.5 text-amber-800">
                <UploadCloud className="h-5 w-5" />
              </div>
              <p className="mt-2.5 text-xs sm:text-sm font-medium text-neutral-800">
                Kéo thả nhiều ảnh vào đây, hoặc{" "}
                <span className="text-amber-700 underline">
                  bấm để chọn từ máy tính
                </span>
              </p>
              <p className="mt-1 text-[11px] text-neutral-500">
                Ảnh mới sẽ được tải lên máy chủ R2 khi bạn bấm &quot;Lưu&quot;
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png, image/jpeg, image/webp, image/gif"
              multiple
              onChange={handleFileInputChange}
              className="hidden"
            />
          </div>

          {/* Selected Images Preview List */}
          {items.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-700">
                  Danh sách hình ảnh ({items.length} ảnh)
                </span>
                <span className="text-[11px] text-neutral-500">
                  Dùng mũi tên để sắp xếp thứ tự trang
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#EDE5D8] bg-[#FDFBF7] p-2.5 flex flex-col gap-2 shadow-2xs"
                  >
                    {/* Card top controls */}
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                        #{idx + 1}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0 || isSaving}
                          onClick={() => handleMoveItem(idx, -1)}
                          title="Chuyển sang trái"
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === items.length - 1 || isSaving}
                          onClick={() => handleMoveItem(idx, 1)}
                          title="Chuyển sang phải"
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleRemoveItem(item.id)}
                          title="Xóa ảnh này"
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Preview image */}
                    <div className="relative h-32 w-full overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100">
                      <img
                        src={item.url}
                        alt={item.fileName || `Ảnh ${idx + 1}`}
                        className="h-full w-full object-contain bg-white"
                      />
                      <div className="absolute bottom-1.5 left-1.5">
                        {item.file ? (
                          <span className="inline-flex items-center rounded-full bg-amber-900/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                            Chờ tải lên
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-800/80 px-2 py-0.5 text-[10px] font-semibold text-white">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            <span>Đã lưu</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Optional caption */}
                    <input
                      type="text"
                      value={item.caption}
                      disabled={isSaving}
                      onChange={(e) =>
                        handleUpdateCaption(item.id, e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.preventDefault();
                      }}
                      placeholder="Chú thích ảnh (tùy chọn)..."
                      className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-neutral-800 outline-none focus:border-amber-600 focus:ring-1 focus:ring-amber-500/20"
                    />

                    {item.fileName && (
                      <p className="truncate text-[10px] text-neutral-500 px-0.5">
                        {item.fileName}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#EDE5D8] bg-[#FBF9F4] px-5 py-3.5">
          <div className="flex items-center gap-2">
            {isEditing && onDelete && (
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={handleDeleteClick}
                className="rounded-xl border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Xóa nút này</span>
              </Button>
            )}
            {uploadProgressText && (
              <span className="flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{uploadProgressText}</span>
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={onClose}
              className="rounded-xl border-neutral-200 px-4 py-2 text-xs sm:text-sm font-semibold text-neutral-700 hover:bg-white cursor-pointer"
            >
              Huỷ bỏ
            </Button>

            <Button
              type="button"
              variant="golden"
              disabled={isSaving}
              onClick={handleSaveClick}
              className="rounded-xl px-5 py-2 text-xs sm:text-sm font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>{isEditing ? "Cập nhật nút" : "Lưu & Chèn nút"}</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
