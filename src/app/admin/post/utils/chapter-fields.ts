import type {
  CategoryChapterGroupType,
  UpdatePostPayloadType,
} from "@/api/post/post.type";

export interface ChapterOptionItem {
  chapter: number;
  chapterTitle: string;
  count?: number;
  isCustom?: boolean;
}

/**
 * Merges chapters returned from `GET /posts/category/order-by-chapter` with
 * locally created custom chapters, deduplicating by `chapter` and sorting ascending.
 */
export function mergeChapterOptions(
  groups: CategoryChapterGroupType[] | undefined,
  customChapters: ChapterOptionItem[] = []
): ChapterOptionItem[] {
  const map = new Map<number, ChapterOptionItem>();

  if (Array.isArray(groups)) {
    for (const group of groups) {
      if (!Array.isArray(group.data)) continue;
      for (const item of group.data) {
        if (!Number.isInteger(item.chapter) || item.chapter < 1) continue;
        const existing = map.get(item.chapter);
        if (existing) {
          map.set(item.chapter, {
            ...existing,
            chapterTitle:
              existing.chapterTitle ||
              item.chapterTitle ||
              `Quyển ${item.chapter}`,
            count: (existing.count || 0) + (item.count || 0),
          });
        } else {
          map.set(item.chapter, {
            chapter: item.chapter,
            chapterTitle: item.chapterTitle || `Quyển ${item.chapter}`,
            count: item.count,
          });
        }
      }
    }
  }

  for (const custom of customChapters) {
    if (!Number.isInteger(custom.chapter) || custom.chapter < 1) continue;
    map.set(custom.chapter, {
      ...map.get(custom.chapter),
      ...custom,
      chapterTitle: custom.chapterTitle?.trim() || `Quyển ${custom.chapter}`,
      isCustom: true,
    });
  }

  return Array.from(map.values()).sort((a, b) => a.chapter - b.chapter);
}

/**
 * Returns the next suggested chapter number (`max + 1`, or `1` when empty).
 */
export function getNextChapterNumber(options: ChapterOptionItem[]): number {
  if (!options || options.length === 0) return 1;
  const maxChapter = options.reduce(
    (max, item) => (item.chapter > max ? item.chapter : max),
    0
  );
  return maxChapter + 1;
}

/**
 * Suggests a default `Quyển {N}` chapter title when `chapter` changes
 * and the current title is blank or still matches the previous auto-suggested pattern.
 */
export function suggestChapterTitle(
  nextChapter: string,
  currentTitle: string,
  previousChapter: string
): string {
  const trimmedNext = nextChapter.trim();
  if (!/^\d+$/.test(trimmedNext)) {
    return currentTitle;
  }

  const parsedNext = Number(trimmedNext);
  if (!Number.isInteger(parsedNext) || parsedNext < 1) {
    return currentTitle;
  }

  const trimmedTitle = currentTitle.trim();
  const trimmedPrev = previousChapter.trim();
  const expectedPrevDefault =
    trimmedPrev && /^\d+$/.test(trimmedPrev) ? `quyển ${Number(trimmedPrev)}` : "";

  if (
    trimmedTitle === "" ||
    (expectedPrevDefault !== "" && trimmedTitle.toLowerCase() === expectedPrevDefault)
  ) {
    return `Quyển ${parsedNext}`;
  }

  return currentTitle;
}

/**
 * Validates the chapter number input before submitting.
 * Returns a Vietnamese validation message or `undefined` when valid.
 */
export function validateChapterInput(
  chapterStr: string,
  hasInitialChapter: boolean
): string | undefined {
  const trimmed = chapterStr.trim();
  if (trimmed === "") {
    return hasInitialChapter ? "Số quyển phải là số nguyên >= 1" : undefined;
  }

  if (!/^\d+$/.test(trimmed)) {
    return "Số quyển phải là số nguyên dương (ví dụ: 1, 2, ...)";
  }

  const num = Number(trimmed);
  if (!Number.isInteger(num) || num < 1) {
    return "Số quyển phải là số nguyên >= 1";
  }

  return undefined;
}

export interface BuildAudioUpdatePayloadParams {
  baseAudio: UpdatePostPayloadType["audio"] | undefined;
  isBachThoai: boolean;
  chapterStr: string;
  chapterTitleStr: string;
  initialChapter?: number | null;
  initialChapterTitle?: string | null;
}

/**
 * Merges chapter & chapterTitle fields into `payload.audio` for Bạch thoại Phật Pháp posts,
 * allowing metadata-only updates without re-uploading or re-sending `audioUrl`.
 */
export function buildAudioUpdatePayload({
  baseAudio,
  isBachThoai,
  chapterStr,
  chapterTitleStr,
  initialChapter,
  initialChapterTitle,
}: BuildAudioUpdatePayloadParams): UpdatePostPayloadType["audio"] | undefined {
  if (!isBachThoai) {
    return baseAudio;
  }

  const trimmedChapter = chapterStr.trim();
  const parsedChapter =
    /^\d+$/.test(trimmedChapter) && Number(trimmedChapter) >= 1
      ? Number(trimmedChapter)
      : undefined;

  const trimmedTitle = chapterTitleStr.trim();
  const initialChapterNum =
    initialChapter !== null && initialChapter !== undefined ? initialChapter : undefined;
  const initialTitle = (initialChapterTitle || "").trim();

  const chapterChanged =
    parsedChapter !== undefined && parsedChapter !== initialChapterNum;
  const chapterTitleChanged =
    trimmedTitle !== initialTitle && (trimmedTitle !== "" || initialTitle !== "");

  if (baseAudio) {
    return {
      ...baseAudio,
      ...(parsedChapter !== undefined ? { chapter: parsedChapter } : {}),
      ...(trimmedTitle !== "" || initialTitle !== ""
        ? { chapterTitle: trimmedTitle }
        : {}),
    };
  }

  if (!chapterChanged && !chapterTitleChanged) {
    return undefined;
  }

  return {
    ...(chapterChanged && parsedChapter !== undefined ? { chapter: parsedChapter } : {}),
    ...(chapterTitleChanged ? { chapterTitle: trimmedTitle } : {}),
  };
}
