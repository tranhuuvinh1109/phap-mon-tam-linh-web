"use client";

import { BookOpen } from "lucide-react";
import React, { useState } from "react";
import {
  NiemKinhContentData,
  NiemKinhStepImageButton,
  NiemKinhStepItem,
  extractStepImageButtonIdsFromHtml,
} from "@/app/admin/post/types";
import { NiemKinhImageViewerModal } from "./niem-kinh-image-viewer-modal";

interface NiemKinhAccordionProps {
  data: NiemKinhContentData;
  defaultExpandedIds?: string[];
  className?: string;
  allowToggle?: boolean;
}

const cleanHtmlText = (str?: string) => {
  if (!str) return "";
  return str
    .replace(/&nbsp;/g, " ")
    .replace(/\u00a0/g, " ")
    .replace(/&ZeroWidthSpace;/g, "")
    .replace(/\u200B/g, "")
    .replace(/\uFEFF/g, "");
};

export const NiemKinhAccordion: React.FC<NiemKinhAccordionProps> = ({
  data,
  defaultExpandedIds,
  className = "",
  allowToggle = true,
}) => {
  // If defaultExpandedIds not explicitly provided, open Step 1 by default
  const initialExpandedIds = React.useMemo(() => {
    if (defaultExpandedIds) return new Set(defaultExpandedIds);
    const set = new Set<string>();
    if (data.steps && data.steps.length > 0) {
      if (data.steps[0]?.id) set.add(data.steps[0].id);
    }
    return set;
  }, [data.steps, defaultExpandedIds]);

  const [expandedIds, setExpandedIds] = useState<Set<string>>(initialExpandedIds);
  const [activeViewer, setActiveViewer] = useState<{
    stepTitle: string;
    button: NiemKinhStepImageButton;
  } | null>(null);

  const toggleStep = (stepId: string) => {
    if (!allowToggle) return;
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(stepId)) {
        next.delete(stepId);
      } else {
        next.add(stepId);
      }
      return next;
    });
  };

  const openStepButtonViewer = (step: NiemKinhStepItem, btnId: string | null) => {
    if (!btnId || !step.imageButtons?.length) return;
    const matched = step.imageButtons.find((b) => b.id === btnId);
    if (matched && matched.images.length > 0) {
      setActiveViewer({
        stepTitle: step.title,
        button: matched,
      });
    }
  };

  const handleStepContentClick = (step: NiemKinhStepItem, e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const btnEl = target?.closest<HTMLElement>("[data-step-btn-id]");
    if (!btnEl) return;
    e.preventDefault();
    e.stopPropagation();
    openStepButtonViewer(step, btnEl.getAttribute("data-step-btn-id"));
  };

  const handleStepContentKeyDown = (
    step: NiemKinhStepItem,
    e: React.KeyboardEvent<HTMLDivElement>
  ) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const target = e.target as HTMLElement | null;
    const btnEl = target?.closest<HTMLElement>("[data-step-btn-id]");
    if (!btnEl) return;
    e.preventDefault();
    e.stopPropagation();
    openStepButtonViewer(step, btnEl.getAttribute("data-step-btn-id"));
  };

  return (
    <div
      className={`niem-kinh-accordion-container mx-auto w-full max-w-4xl space-y-4 ${className}`}
    >
      {/* 1. Header Subtitle as in screenshot: (Cho người mới bắt đầu) */}
      {data.subtitle && (
        <div className="space-y-1 px-2 py-2 text-center">
          {data.subtitle.split("\n").map((line, idx) => (
            <p
              key={idx}
              className="text-sm leading-relaxed font-semibold tracking-wide break-words whitespace-normal text-neutral-800 sm:text-base"
            >
              {cleanHtmlText(line)}
            </p>
          ))}
        </div>
      )}

      {/* 2. Accordion Step Bars */}
      <div className="w-full max-w-full divide-y divide-amber-200/90 overflow-hidden rounded-xl border border-amber-300/80 bg-[#FEF9EE] shadow-xs">
        {data.steps.map((step: NiemKinhStepItem) => {
          const isExpanded = expandedIds.has(step.id);

          return (
            <div key={step.id} className="niem-kinh-step-row w-full max-w-full transition-colors">
              {/* Step Header Bar */}
              <button
                type="button"
                onClick={() => toggleStep(step.id)}
                className="group flex w-full cursor-pointer items-start gap-2.5 bg-[#FEDA7A] px-3.5 py-3 text-left transition-colors select-none hover:bg-[#FCD34D] active:bg-[#F59E0B]/20 sm:px-6"
                aria-expanded={isExpanded}
              >
                {/* Prefix Sign: Minus (-) when open, Plus (+) when closed */}
                <span className="mt-0.5 w-4 shrink-0 text-center font-mono text-lg leading-none font-black text-[#7A1C16] sm:mt-1 sm:text-xl">
                  {isExpanded ? "—" : "+"}
                </span>

                {/* Step Title in deep reddish-brown font matching image */}
                <span className="min-w-0 flex-1 text-sm leading-snug font-bold tracking-tight break-words whitespace-normal text-[#7A1C16] group-hover:underline sm:text-base">
                  {cleanHtmlText(step.title)}
                </span>
              </button>

              {/* Step Content Body (when open) */}
              {isExpanded && (
                <div className="animate-in fade-in w-full max-w-full space-y-3 overflow-hidden border-t border-amber-200/60 bg-[#FEF9EE] px-3.5 py-3.5 duration-150 sm:px-8 sm:py-5">
                  {(() => {
                    const hasHtmlContent = Boolean(step.content && step.content.trim());
                    const stepButtons = step.imageButtons || [];
                    const embeddedIds = new Set(
                      extractStepImageButtonIdsFromHtml(step.content || "")
                    );
                    const unembeddedButtons = stepButtons.filter(
                      (b) => !embeddedIds.has(b.id) && b.images.length > 0
                    );

                    if (!hasHtmlContent && stepButtons.length === 0) {
                      return (
                        <p className="text-xs text-neutral-400 italic sm:text-sm">
                          (Nội dung bước này đang được cập nhật)
                        </p>
                      );
                    }

                    return (
                      <>
                        {hasHtmlContent && (
                          <div
                            onClick={(e) => handleStepContentClick(step, e)}
                            onKeyDown={(e) => handleStepContentKeyDown(step, e)}
                            className="rich-post-content niem-kinh-step-content w-full max-w-full text-sm leading-relaxed break-words whitespace-normal text-neutral-900 sm:text-base"
                            dangerouslySetInnerHTML={{
                              __html: cleanHtmlText(step.content),
                            }}
                          />
                        )}

                        {unembeddedButtons.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {unembeddedButtons.map((btn) => (
                              <button
                                key={btn.id}
                                type="button"
                                onClick={() =>
                                  setActiveViewer({
                                    stepTitle: step.title,
                                    button: btn,
                                  })
                                }
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-600/80 bg-gradient-to-b from-amber-50 to-amber-100 px-3.5 py-2 text-xs font-bold text-[#7A1C16] shadow-xs transition hover:bg-amber-200 sm:text-sm"
                              >
                                <BookOpen className="h-4 w-4 shrink-0 text-amber-700" />
                                <span>{btn.title}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <style jsx global>{`
        .niem-kinh-accordion-container {
          width: 100%;
          max-width: 100%;
          overflow-wrap: break-word;
          word-break: break-word;
        }
        .niem-kinh-step-row {
          width: 100%;
          max-width: 100%;
        }
        .niem-kinh-step-content {
          width: 100%;
          max-width: 100%;
          white-space: normal !important;
          word-break: break-word !important;
          overflow-wrap: break-word !important;
          word-wrap: break-word !important;
        }
        .niem-kinh-step-content *,
        .niem-kinh-step-content p,
        .niem-kinh-step-content span,
        .niem-kinh-step-content div,
        .niem-kinh-step-content strong,
        .niem-kinh-step-content b,
        .niem-kinh-step-content em,
        .niem-kinh-step-content i {
          max-width: 100% !important;
          white-space: normal !important;
          word-break: break-word !important;
          overflow-wrap: break-word !important;
          word-wrap: break-word !important;
          box-sizing: border-box !important;
        }
        .niem-kinh-step-content [style*="nowrap"],
        .niem-kinh-step-content [style*="no-wrap"] {
          white-space: normal !important;
        }
        .niem-kinh-step-content table {
          display: block;
          width: 100% !important;
          max-width: 100% !important;
          overflow-x: auto;
        }
        .niem-kinh-step-content img {
          max-width: 100% !important;
          height: auto !important;
        }
        .niem-kinh-step-content p {
          margin-bottom: 0.5rem;
          line-height: 1.625;
        }
        .niem-kinh-step-content p:last-child {
          margin-bottom: 0;
        }
        .niem-kinh-step-content strong {
          color: #7a1c16;
          font-weight: 700;
        }
        .niem-kinh-step-content em {
          color: #c2410c;
        }
        .niem-kinh-step-content .ql-step-image-btn {
          display: inline-flex !important;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          margin: 4px 2px;
          border-radius: 12px;
          border: 1.5px solid #d97706;
          background: linear-gradient(to bottom, #fffbeb, #fef3c7);
          color: #7a1c16 !important;
          font-weight: 700;
          font-size: 0.9em;
          line-height: 1.3;
          cursor: pointer;
          box-shadow: 0 1px 3px rgba(122, 28, 22, 0.12);
          transition: all 150ms ease;
          vertical-align: middle;
          user-select: none;
        }
        .niem-kinh-step-content .ql-step-image-btn::before {
          content: "";
          display: inline-block;
          width: 15px;
          height: 15px;
          flex-shrink: 0;
          background-color: #b45309;
          -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z'/%3E%3Cpath d='M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z'/%3E%3C/svg%3E")
            no-repeat center / contain;
          mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z'/%3E%3Cpath d='M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z'/%3E%3C/svg%3E")
            no-repeat center / contain;
        }
        .niem-kinh-step-content .ql-step-image-btn:hover {
          background: #fde68a;
          border-color: #b45309;
          transform: translateY(-1px);
          box-shadow: 0 3px 6px rgba(122, 28, 22, 0.16);
        }
        .niem-kinh-step-content .ql-step-image-btn:active {
          transform: translateY(0);
        }
        .niem-kinh-step-content .ql-step-image-btn:focus-visible {
          outline: 2px solid #d97706;
          outline-offset: 2px;
        }
        .niem-kinh-step-content .ql-step-image-btn > span {
          color: inherit !important;
          font-weight: inherit !important;
          pointer-events: none;
        }
      `}</style>

      <NiemKinhImageViewerModal
        isOpen={Boolean(activeViewer)}
        title={activeViewer?.button.title || ""}
        stepTitle={activeViewer?.stepTitle}
        images={activeViewer?.button.images || []}
        onClose={() => setActiveViewer(null)}
      />
    </div>
  );
};
