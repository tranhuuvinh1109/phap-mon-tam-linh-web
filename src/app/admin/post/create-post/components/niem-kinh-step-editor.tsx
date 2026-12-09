"use client";

import {
  ChevronDown,
  ChevronUp,
  Eye,
  Image as ImageIcon,
  Layers,
  PenLine,
  Plus,
  Trash2,
} from "lucide-react";
import React, { useCallback, useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui";
import { NiemKinhAccordion } from "@/components/post";
import {
  DEFAULT_GENERIC_STEP_DATA,
  DEFAULT_NIEM_KINH_DATA,
  NiemKinhContentData,
  NiemKinhStepImageButton,
  NiemKinhStepItem,
  extractStepImageButtonIdsFromHtml,
  parseNiemKinhContent,
  removeStepImageButtonHtml,
  serializeNiemKinhContent,
  updateStepImageButtonHtml,
} from "../../types/niem-kinh.type";
import { isNiemKinh } from "../../utils/content-type";
import { mergePendingImageMaps } from "../../utils/editor-blob-images";
import { RichTextEditor, type StepImageButtonEmbedData } from "./rich-text-editor";
import { StepImageButtonModal } from "./step-image-button-modal";

interface NiemKinhStepEditorProps {
  value: string;
  onChange: (value: string) => void;
  onPendingImagesChange?: (imagesMap: Map<string, File>) => void;
  error?: string | null;
  categorySlug?: string;
  categoryName?: string;
}

export const NiemKinhStepEditor: React.FC<NiemKinhStepEditorProps> = ({
  value,
  onChange,
  onPendingImagesChange,
  error,
  categorySlug,
  categoryName,
}) => {
  const subtitleId = useId();
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");

  const isNiemKinhCategory = isNiemKinh(undefined, categorySlug, categoryName);

  // Parse initial content or fallback to default template
  const initialData = React.useMemo<NiemKinhContentData>(() => {
    const parsed = parseNiemKinhContent(value);
    if (parsed && parsed.steps && parsed.steps.length > 0) {
      return parsed;
    }
    return isNiemKinhCategory ? DEFAULT_NIEM_KINH_DATA : DEFAULT_GENERIC_STEP_DATA;
  }, [value, isNiemKinhCategory]);

  const [subtitle, setSubtitle] = useState<string>(
    initialData.subtitle || (isNiemKinhCategory ? "(Cho người mới bắt đầu)" : "")
  );
  const [steps, setSteps] = useState<NiemKinhStepItem[]>(initialData.steps);
  const lastSerializedValueRef = React.useRef<string>(value);
  const stepsRef = useRef<NiemKinhStepItem[]>(steps);
  stepsRef.current = steps;
  const subtitleRef = useRef<string>(subtitle);
  subtitleRef.current = subtitle;
  const suppressNextContentChangeRef = useRef(false);
  const pendingImagesMapRef = useRef<Map<string, File>>(new Map());
  const onPendingImagesChangeRef = useRef(onPendingImagesChange);
  onPendingImagesChangeRef.current = onPendingImagesChange;

  // Aggregate pending blob images across all steps so collapsing steps or switching tabs never loses files
  const handleStepPendingImagesChange = useCallback(
    (stepImagesMap: Map<string, File>) => {
      const merged = mergePendingImageMaps(
        pendingImagesMapRef.current,
        stepImagesMap
      );
      pendingImagesMapRef.current = merged;
      onPendingImagesChangeRef.current?.(new Map(merged));
    },
    []
  );

  const [imageButtonModalState, setImageButtonModalState] = useState<{
    isOpen: boolean;
    stepId: string;
    stepTitle: string;
    initialButton: NiemKinhStepImageButton | null;
    insertEmbed?: (btn: StepImageButtonEmbedData) => string;
  } | null>(null);

  // Expanded steps in edit mode (Step 1 expanded by default)
  const [expandedStepIds, setExpandedStepIds] = useState<Set<string>>(() => {
    const initialSet = new Set<string>();
    if (initialData.steps.length > 0) {
      initialSet.add(initialData.steps[0].id);
    }
    return initialSet;
  });

  // Keep parent form updated whenever steps or subtitle change
  const notifyParent = (updatedSubtitle: string, updatedSteps: NiemKinhStepItem[]) => {
    const payload: NiemKinhContentData = {
      type: "niem_kinh_steps",
      subtitle: updatedSubtitle,
      steps: updatedSteps,
    };
    const serialized = serializeNiemKinhContent(payload);
    lastSerializedValueRef.current = serialized;
    onChange(serialized);
  };

  // Synchronize internal state when value or category prop changes from outside (e.g. switching posts)
  useEffect(() => {
    if (value !== lastSerializedValueRef.current) {
      lastSerializedValueRef.current = value;
      const parsed = parseNiemKinhContent(value);
      if (parsed && parsed.steps && parsed.steps.length > 0) {
        setSubtitle(parsed.subtitle || "");
        setSteps(parsed.steps);
        if (parsed.steps[0]?.id) {
          setExpandedStepIds(new Set([parsed.steps[0].id]));
        }
      } else {
        const defaultData = isNiemKinhCategory ? DEFAULT_NIEM_KINH_DATA : DEFAULT_GENERIC_STEP_DATA;
        setSubtitle(defaultData.subtitle || "");
        setSteps(defaultData.steps);
        if (defaultData.steps[0]?.id) {
          setExpandedStepIds(new Set([defaultData.steps[0].id]));
        }
      }
    }
  }, [value, isNiemKinhCategory]);

  // Synchronize on mount if value is empty so default steps are captured
  useEffect(() => {
    if (!value || !value.trim()) {
      notifyParent(subtitle, steps);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Expand / collapse a step
  const toggleStepExpand = (stepId: string) => {
    setExpandedStepIds((prev) => {
      const next = new Set(prev);
      if (next.has(stepId)) {
        next.delete(stepId);
      } else {
        next.add(stepId);
      }
      return next;
    });
  };

  const handleExpandAll = () => {
    setExpandedStepIds(new Set(steps.map((s) => s.id)));
  };

  const handleCollapseAll = () => {
    setExpandedStepIds(new Set());
  };

  // Update subtitle
  const handleSubtitleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newSub = e.target.value;
    setSubtitle(newSub);
    notifyParent(newSub, steps);
  };

  // Update step title
  const handleUpdateStepTitle = (stepId: string, newTitle: string) => {
    const updated = steps.map((s) => (s.id === stepId ? { ...s, title: newTitle } : s));
    setSteps(updated);
    notifyParent(subtitle, updated);
  };

  // Update step content
  const handleUpdateStepContent = (stepId: string, newContent: string) => {
    if (suppressNextContentChangeRef.current) return;
    const updated = stepsRef.current.map((s) =>
      s.id === stepId ? { ...s, content: newContent } : s
    );
    setSteps(updated);
    notifyParent(subtitleRef.current, updated);
  };

  // Request adding an inline image button at cursor
  const handleRequestAddImageButton = (
    stepId: string,
    stepTitle: string,
    insertEmbed: (btn: StepImageButtonEmbedData) => string
  ) => {
    setImageButtonModalState({
      isOpen: true,
      stepId,
      stepTitle,
      initialButton: null,
      insertEmbed,
    });
  };

  // Request editing an existing inline image button clicked inside RichTextEditor
  const handleRequestEditImageButton = (stepId: string, btnId: string) => {
    const targetStep = stepsRef.current.find((s) => s.id === stepId);
    if (!targetStep) return;
    const found = targetStep.imageButtons?.find((b) => b.id === btnId);
    if (!found) return;

    setImageButtonModalState({
      isOpen: true,
      stepId,
      stepTitle: targetStep.title,
      initialButton: found,
    });
  };

  // Save inline image button (add or update) atomically
  const handleSaveImageButton = (savedButton: NiemKinhStepImageButton) => {
    if (!imageButtonModalState) return;
    const { stepId, initialButton, insertEmbed } = imageButtonModalState;

    if (!initialButton && insertEmbed) {
      suppressNextContentChangeRef.current = true;
      const newHtml = insertEmbed({
        id: savedButton.id,
        title: savedButton.title,
        count: savedButton.images.length,
      });
      suppressNextContentChangeRef.current = false;

      const updated = stepsRef.current.map((s) => {
        if (s.id !== stepId) return s;
        return {
          ...s,
          content: newHtml,
          imageButtons: [...(s.imageButtons || []), savedButton],
        };
      });
      setSteps(updated);
      notifyParent(subtitleRef.current, updated);
      return;
    }

    // Edit existing button
    const updated = stepsRef.current.map((s) => {
      if (s.id !== stepId) return s;
      const existingButtons = s.imageButtons || [];
      const exists = existingButtons.some((b) => b.id === savedButton.id);
      const nextButtons = exists
        ? existingButtons.map((b) => (b.id === savedButton.id ? savedButton : b))
        : [...existingButtons, savedButton];
      return {
        ...s,
        content: updateStepImageButtonHtml(s.content, savedButton),
        imageButtons: nextButtons,
      };
    });
    setSteps(updated);
    notifyParent(subtitleRef.current, updated);
  };

  // Delete inline image button from both step.imageButtons and step.content HTML
  const handleDeleteImageButton = (buttonId: string) => {
    if (!imageButtonModalState) return;
    const { stepId } = imageButtonModalState;

    const updated = stepsRef.current.map((s) => {
      if (s.id !== stepId) return s;
      const nextButtons = (s.imageButtons || []).filter((b) => b.id !== buttonId);
      return {
        ...s,
        content: removeStepImageButtonHtml(s.content, buttonId),
        ...(nextButtons.length > 0 ? { imageButtons: nextButtons } : { imageButtons: undefined }),
      };
    });
    setSteps(updated);
    notifyParent(subtitleRef.current, updated);
  };

  // Move step up
  const handleMoveUp = (index: number) => {
    if (index <= 0) return;
    const updated = [...steps];
    const temp = updated[index - 1];
    updated[index - 1] = updated[index];
    updated[index] = temp;
    setSteps(updated);
    notifyParent(subtitle, updated);
  };

  // Move step down
  const handleMoveDown = (index: number) => {
    if (index >= steps.length - 1) return;
    const updated = [...steps];
    const temp = updated[index + 1];
    updated[index + 1] = updated[index];
    updated[index] = temp;
    setSteps(updated);
    notifyParent(subtitle, updated);
  };

  // Delete step
  const handleDeleteStep = (stepId: string) => {
    if (steps.length <= 1) return; // Keep at least one step
    const updated = steps.filter((s) => s.id !== stepId);
    setSteps(updated);
    setExpandedStepIds((prev) => {
      const next = new Set(prev);
      next.delete(stepId);
      return next;
    });
    notifyParent(subtitle, updated);
  };

  // CỘNG THÊM BƯỚC (Button to add step)
  const handleAddStep = () => {
    // Generate intelligent default name like "Bước X"
    let nextStepNum = steps.length + 1;
    // Look at existing "Bước N"
    const stepNumbers = steps
      .map((s) => {
        const match = s.title.match(/bước\s+(\d+)/i);
        return match ? parseInt(match[1], 10) : 0;
      })
      .filter((n) => n > 0);

    if (stepNumbers.length > 0) {
      nextStepNum = Math.max(...stepNumbers) + 1;
    }

    const newStepId = `step-${Date.now()}`;
    const newStep: NiemKinhStepItem = {
      id: newStepId,
      title: `Bước ${nextStepNum}`,
      content: "",
    };

    const updated = [...steps, newStep];
    setSteps(updated);

    // Automatically expand newly created step for editing
    setExpandedStepIds((prev) => {
      const next = new Set(prev);
      next.add(newStepId);
      return next;
    });

    notifyParent(subtitle, updated);
  };

  const previewData: NiemKinhContentData = {
    type: "niem_kinh_steps",
    subtitle,
    steps,
  };

  return (
    <div className="space-y-4">
      {/* 1. Header Toolbar */}
      <div className="flex flex-col gap-3 border-b border-[#EDE5D8] pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <h3 className="text-sm font-bold text-neutral-900">
              Nội dung bài viết Niệm Kinh (Các bước tụng niệm){" "}
              <span className="text-amber-700">*</span>
            </h3>
            <p className="text-xs text-neutral-500">
              Nhập các bước theo mẫu trình bày từng bước (có thể cộng thêm bước và soạn thảo văn
              bản).
            </p>
          </div>
        </div>

        {/* Edit / Preview Tabs */}
        <div className="flex shrink-0 items-center rounded-lg border border-neutral-200 bg-neutral-100 p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab("edit")}
            className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 transition-colors ${
              activeTab === "edit"
                ? "bg-white font-semibold text-neutral-900 shadow-2xs"
                : "text-neutral-500 hover:text-neutral-900"
            }`}
          >
            <PenLine className="h-3.5 w-3.5 text-amber-700" />
            <span>Soạn thảo ({steps.length} bước)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("preview")}
            className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 transition-colors ${
              activeTab === "preview"
                ? "bg-white font-semibold text-neutral-900 shadow-2xs"
                : "text-neutral-500 hover:text-neutral-900"
            }`}
          >
            <Eye className="h-3.5 w-3.5 text-amber-700" />
            <span>Xem trước giao diện</span>
          </button>
        </div>
      </div>

      {/* 2. TAB: SOẠN THẢO (EDIT MODE) */}
      {activeTab === "edit" ? (
        <div className="space-y-4">
          {/* Subtitle / Note Field */}
          <div className="space-y-1.5 rounded-xl border border-amber-200/90 bg-[#FAF7F0] p-4">
            <label
              htmlFor={subtitleId}
              className="block text-xs font-bold tracking-wider text-amber-900 uppercase"
            >
              Phụ đề / Lời dẫn đầu mục (hiển thị căn giữa trên cùng)
            </label>
            <textarea
              id={subtitleId}
              rows={2}
              value={subtitle}
              onChange={handleSubtitleChange}
              placeholder="(Cho người mới bắt đầu)"
              className="w-full rounded-lg border border-amber-300/80 bg-white p-2.5 text-xs text-neutral-900 transition outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 sm:text-sm"
            />
            <p className="text-[11px] text-neutral-500">Ví dụ: (Cho người mới bắt đầu)</p>
          </div>

          {/* Quick controls: Expand all / Collapse all */}
          <div className="flex items-center justify-between px-1 text-xs text-neutral-600">
            <span className="font-semibold text-neutral-700">
              Danh sách các bước ({steps.length} bước)
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleExpandAll}
                className="cursor-pointer hover:text-amber-800 hover:underline"
              >
                Mở tất cả
              </button>
              <span className="text-neutral-300">|</span>
              <button
                type="button"
                onClick={handleCollapseAll}
                className="cursor-pointer hover:text-amber-800 hover:underline"
              >
                Thu gọn tất cả
              </button>
            </div>
          </div>

          {/* Steps Accordion List */}
          <div className="space-y-3">
            {steps.map((step, index) => {
              const isExpanded = expandedStepIds.has(step.id);

              return (
                <div
                  key={step.id}
                  className={`overflow-hidden rounded-xl border transition-all ${
                    isExpanded
                      ? "border-amber-300 shadow-2xs"
                      : "border-amber-200/80 hover:border-amber-300"
                  }`}
                >
                  {/* Step Header Bar (Styling matching the screenshot) */}
                  <div className="flex items-center justify-between bg-[#FEDA7A] px-3 py-2.5 transition-colors select-none sm:px-4">
                    {/* Left: Expand/collapse toggle + Title */}
                    <button
                      type="button"
                      onClick={() => toggleStepExpand(step.id)}
                      className="group flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                    >
                      <span className="w-4 shrink-0 text-center font-mono text-lg leading-none font-black text-[#7A1C16]">
                        {isExpanded ? "—" : "+"}
                      </span>
                      <span className="truncate text-sm font-bold text-[#7A1C16] group-hover:underline">
                        {step.title || `Bước ${index + 1}`}
                      </span>
                      {!isExpanded && step.content && (
                        <span className="hidden truncate text-[11px] text-amber-900/70 italic md:inline">
                          (Đã có nội dung)
                        </span>
                      )}
                      {!isExpanded &&
                        (() => {
                          const allBtns = step.imageButtons || [];
                          if (allBtns.length === 0) return null;
                          const embeddedIds = new Set(
                            extractStepImageButtonIdsFromHtml(step.content)
                          );
                          const activeBtns =
                            embeddedIds.size > 0
                              ? allBtns.filter((b) => embeddedIds.has(b.id))
                              : allBtns;
                          if (activeBtns.length === 0) return null;
                          const totalImages = activeBtns.reduce(
                            (sum, b) => sum + b.images.length,
                            0
                          );
                          return (
                            <span className="hidden shrink-0 items-center gap-1 rounded-full border border-amber-800/20 bg-amber-900/10 px-2 py-0.5 text-[11px] font-semibold text-[#7A1C16] sm:inline-flex">
                              <ImageIcon className="h-3 w-3" />
                              <span>
                                {activeBtns.length} nút · {totalImages} ảnh
                              </span>
                            </span>
                          );
                        })()}
                    </button>

                    {/* Right: Actions (Move up, Move down, Delete) */}
                    <div className="ml-2 flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveUp(index)}
                        disabled={index === 0}
                        title="Di chuyển lên"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-amber-100/80 text-amber-900 transition hover:bg-amber-200 disabled:pointer-events-none disabled:opacity-30"
                      >
                        <ChevronUp className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleMoveDown(index)}
                        disabled={index === steps.length - 1}
                        title="Di chuyển xuống"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-amber-100/80 text-amber-900 transition hover:bg-amber-200 disabled:pointer-events-none disabled:opacity-30"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteStep(step.id)}
                        disabled={steps.length <= 1}
                        title="Xóa bước này"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-red-100/80 text-red-700 transition hover:bg-red-200 disabled:pointer-events-none disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Step Expanded Form Panel */}
                  {isExpanded && (
                    <div className="space-y-4 border-t border-amber-200/60 bg-[#FEF9EE] p-4 sm:p-5">
                      {/* Title Edit Field */}
                      <div>
                        <label className="mb-1 block text-xs font-bold text-neutral-700">
                          Tiêu đề bước (vd: Bước 1, Niệm các chú nhỏ, Bước 6, Lưu ý...):
                        </label>
                        <input
                          type="text"
                          value={step.title}
                          onChange={(e) => handleUpdateStepTitle(step.id, e.target.value)}
                          placeholder={`Bước ${index + 1}`}
                          className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 sm:w-80 sm:text-sm"
                        />
                      </div>

                      {/* Rich Text Editor for this specific step */}
                      <div>
                        <label className="mb-1 block text-xs font-bold text-neutral-700">
                          Nội dung của bước này (Trình soạn thảo văn bản):
                        </label>
                        <RichTextEditor
                          value={step.content}
                          onChange={(content) => handleUpdateStepContent(step.id, content)}
                          onPendingImagesChange={handleStepPendingImagesChange}
                          placeholder={`Nhập kinh văn, số biến niệm, chỉ dẫn cho ${step.title}...`}
                          hideHeader={true}
                          minHeight="140px"
                          enableStepImageButton={true}
                          onRequestAddStepImageButton={(insertEmbed) =>
                            handleRequestAddImageButton(
                              step.id,
                              step.title || `Bước ${index + 1}`,
                              insertEmbed
                            )
                          }
                          onEditStepImageButton={(btnId) =>
                            handleRequestEditImageButton(step.id, btnId)
                          }
                        />
                        <p className="mt-1.5 text-[11px] text-neutral-500">
                          Mẹo: Đặt con trỏ vào vị trí muốn chèn rồi bấm{" "}
                          <strong className="text-amber-800">«Thêm file chi tiết»</strong> trên
                          thanh công cụ. Bấm trực tiếp vào nút đã chèn để đổi chữ hoặc sửa ảnh.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* 3. BUTTON CỘNG THÊM BƯỚC */}
          <div className="pt-2">
            <Button
              type="button"
              onClick={handleAddStep}
              variant="golden"
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold shadow-sm transition-all sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              <span>Cộng thêm bước</span>
            </Button>
          </div>
        </div>
      ) : (
        /* 3. TAB: XEM TRƯỚC HIỂN THỊ (PREVIEW MODE) */
        <div className="space-y-6 rounded-2xl border border-amber-200/90 bg-white p-5 shadow-2xs sm:p-8">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
              <Eye className="h-4 w-4" />
              <span>Giao diện thực tế hiển thị cho Phật tử (như ảnh đính kèm)</span>
            </div>
            <span className="text-xs text-neutral-400">
              Có thể nhấn trực tiếp vào từng bước để thử đóng/mở
            </span>
          </div>

          <NiemKinhAccordion data={previewData} allowToggle={true} />
        </div>
      )}

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}

      <StepImageButtonModal
        isOpen={Boolean(imageButtonModalState?.isOpen)}
        stepTitle={imageButtonModalState?.stepTitle}
        initialButton={imageButtonModalState?.initialButton}
        onClose={() => setImageButtonModalState(null)}
        onSave={handleSaveImageButton}
        onDelete={handleDeleteImageButton}
      />
    </div>
  );
};
