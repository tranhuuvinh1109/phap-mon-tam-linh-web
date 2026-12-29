"use client";

import { BookOpen, Check, Loader2, Plus, X } from "lucide-react";
import React, { useEffect, useId, useState } from "react";

import { Button } from "@/components/ui";
import {
  type ChapterOptionItem,
  getNextChapterNumber,
  suggestChapterTitle,
  validateChapterInput,
} from "../../utils/chapter-fields";

const CREATE_NEW_OPTION_VALUE = "__CREATE_NEW__";

interface ChapterSelectFieldProps {
  categoryName?: string;
  chapter?: number | null;
  chapterTitle?: string | null;
  options: ChapterOptionItem[];
  isLoading?: boolean;
  onSelectChapter: (chapter: number | null, chapterTitle: string | null) => void;
  onAddCustomChapter: (option: ChapterOptionItem) => void;
  onPendingCreateStateChange?: (isCreating: boolean) => void;
}

export const ChapterSelectField: React.FC<ChapterSelectFieldProps> = ({
  categoryName,
  chapter,
  chapterTitle,
  options,
  isLoading = false,
  onSelectChapter,
  onAddCustomChapter,
  onPendingCreateStateChange,
}) => {
  const selectId = useId();
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newChapterStr, setNewChapterStr] = useState("");
  const [newChapterTitle, setNewChapterTitle] = useState("");
  const [createError, setCreateError] = useState<string | undefined>(undefined);

  useEffect(() => {
    onPendingCreateStateChange?.(isCreatingNew);
  }, [isCreatingNew, onPendingCreateStateChange]);

  const openCreateForm = () => {
    const suggestedNum = getNextChapterNumber(options);
    setNewChapterStr(String(suggestedNum));
    setNewChapterTitle(`Quyển ${suggestedNum}`);
    setCreateError(undefined);
    setIsCreatingNew(true);
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === CREATE_NEW_OPTION_VALUE) {
      openCreateForm();
      return;
    }

    setIsCreatingNew(false);
    setCreateError(undefined);

    if (!val) {
      onSelectChapter(null, null);
      return;
    }

    const num = Number(val);
    const matched = options.find((opt) => opt.chapter === num);
    onSelectChapter(num, matched?.chapterTitle || `Quyển ${num}`);
  };

  const handleConfirmCreate = () => {
    const trimmed = newChapterStr.trim();
    if (!trimmed) {
      setCreateError("Vui lòng nhập số quyển (>= 1)");
      return;
    }

    const validationError = validateChapterInput(trimmed, false);
    if (validationError) {
      setCreateError(validationError);
      return;
    }

    const parsedNum = Number(trimmed);
    const finalTitle = newChapterTitle.trim() || `Quyển ${parsedNum}`;

    onAddCustomChapter({
      chapter: parsedNum,
      chapterTitle: finalTitle,
      isCustom: true,
    });
    onSelectChapter(parsedNum, finalTitle);
    setIsCreatingNew(false);
    setCreateError(undefined);
  };

  const handleCancelCreate = () => {
    setIsCreatingNew(false);
    setCreateError(undefined);
  };

  const selectValue = isCreatingNew
    ? CREATE_NEW_OPTION_VALUE
    : chapter !== null && chapter !== undefined
      ? String(chapter)
      : "";

  return (
    <div className="rounded-2xl border border-amber-200/80 bg-[#FDFBF7]/90 p-5 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={selectId}
          className="flex items-center gap-2 text-sm font-semibold text-neutral-800"
        >
          <BookOpen className="h-4 w-4 text-amber-700" />
          <span>Chọn Quyển (Chapter)</span>
        </label>

        {isLoading ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-amber-700">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Đang tải danh sách quyển...</span>
          </span>
        ) : (
          <span className="text-xs text-neutral-500">
            {options.length > 0
              ? `Đã tải ${options.length} quyển thuộc "${categoryName || "danh mục"}"`
              : `Chưa có quyển nào trong "${categoryName || "danh mục"}"`}
          </span>
        )}
      </div>

      <div className="relative">
        <select
          id={selectId}
          value={selectValue}
          onChange={handleSelectChange}
          disabled={isLoading}
          className="w-full appearance-none rounded-xl border border-neutral-200 bg-white px-4 py-2.5 pr-10 text-sm text-neutral-900 transition-colors focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500/20 disabled:bg-neutral-100 disabled:cursor-not-allowed cursor-pointer"
        >
          <option value="">-- Chọn quyển (tùy chọn) --</option>
          {options.map((opt) => (
            <option key={opt.chapter} value={String(opt.chapter)}>
              {opt.chapterTitle}
              {opt.count !== undefined
                ? ` (${opt.count} bài)`
                : opt.isCustom
                  ? " (Mới tạo)"
                  : ""}
            </option>
          ))}
          <option value={CREATE_NEW_OPTION_VALUE}>
            + Tạo chapter (Quyển) mới...
          </option>
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-neutral-400">
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
          ) : (
            <BookOpen className="h-4 w-4 text-amber-600/70" />
          )}
        </div>
      </div>

      {!isCreatingNew && chapter !== null && chapter !== undefined && (
        <p className="text-xs text-amber-800 font-medium">
          Đang chọn: <strong>{chapterTitle || `Quyển ${chapter}`}</strong> (chapter = {chapter})
        </p>
      )}

      {isCreatingNew && (
        <div className="rounded-xl border border-amber-300/80 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <Plus className="h-3.5 w-3.5" />
              <span>Tạo chapter (Quyển) mới</span>
            </span>
            <button
              type="button"
              onClick={handleCancelCreate}
              className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition"
              aria-label="Đóng tạo chapter mới"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Số quyển (Chapter) <span className="text-amber-700">*</span>
              </label>
              <input
                type="number"
                min={1}
                step={1}
                value={newChapterStr}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setNewChapterTitle((prevTitle) =>
                    suggestChapterTitle(nextVal, prevTitle, newChapterStr)
                  );
                  setNewChapterStr(nextVal);
                  if (createError) setCreateError(undefined);
                }}
                placeholder="Ví dụ: 1, 2, ..."
                className={`w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-neutral-900 outline-none transition focus:ring-2 ${
                  createError
                    ? "border-red-400 focus:border-red-500 focus:ring-red-200"
                    : "border-neutral-200 focus:border-amber-600 focus:ring-amber-500/20"
                }`}
              />
              {createError && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {createError}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Tên quyển (Chapter Title)
              </label>
              <input
                type="text"
                value={newChapterTitle}
                onChange={(e) => setNewChapterTitle(e.target.value)}
                placeholder="Ví dụ: Quyển 2"
                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-sm text-neutral-900 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancelCreate}
              className="rounded-xl text-xs"
            >
              Huỷ
            </Button>
            <Button
              type="button"
              variant="golden"
              size="sm"
              onClick={handleConfirmCreate}
              className="rounded-xl text-xs flex items-center gap-1.5"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Áp dụng</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
