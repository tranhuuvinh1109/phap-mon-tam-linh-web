import { describe, expect, it } from "vitest";
import {
  buildAudioUpdatePayload,
  getNextChapterNumber,
  mergeChapterOptions,
  suggestChapterTitle,
  validateChapterInput,
} from "./chapter-fields";

describe("chapter-fields helpers", () => {
  describe("suggestChapterTitle", () => {
    it("should suggest Quyển N when current title is blank", () => {
      expect(suggestChapterTitle("1", "", "")).toBe("Quyển 1");
      expect(suggestChapterTitle("2", "   ", "")).toBe("Quyển 2");
    });

    it("should update default Quyển title when switching chapter number", () => {
      expect(suggestChapterTitle("2", "Quyển 1", "1")).toBe("Quyển 2");
      expect(suggestChapterTitle("12", "quyển 2", "2")).toBe("Quyển 12");
    });

    it("should preserve custom chapterTitle edited by admin", () => {
      expect(suggestChapterTitle("2", "Quyển 1 (Bản đặc biệt)", "1")).toBe(
        "Quyển 1 (Bản đặc biệt)"
      );
    });

    it("should keep current title when nextChapter is empty or invalid", () => {
      expect(suggestChapterTitle("", "Quyển 1", "1")).toBe("Quyển 1");
      expect(suggestChapterTitle("0", "Quyển 1", "1")).toBe("Quyển 1");
    });
  });

  describe("validateChapterInput", () => {
    it("should allow empty input when post had no initial chapter", () => {
      expect(validateChapterInput("", false)).toBeUndefined();
      expect(validateChapterInput("   ", false)).toBeUndefined();
    });

    it("should reject clearing chapter when post already had a chapter in DB", () => {
      expect(validateChapterInput("", true)).toBeDefined();
    });

    it("should reject non-positive or non-integer values", () => {
      expect(validateChapterInput("0", false)).toBeDefined();
      expect(validateChapterInput("-2", false)).toBeDefined();
      expect(validateChapterInput("1.5", false)).toBeDefined();
      expect(validateChapterInput("abc", false)).toBeDefined();
    });

    it("should accept valid positive integers", () => {
      expect(validateChapterInput("1", false)).toBeUndefined();
      expect(validateChapterInput("12", true)).toBeUndefined();
    });
  });

  describe("buildAudioUpdatePayload", () => {
    it("should return baseAudio unchanged when post is not Bạch thoại Phật pháp", () => {
      expect(
        buildAudioUpdatePayload({
          baseAudio: undefined,
          isBachThoai: false,
          chapterStr: "1",
          chapterTitleStr: "Quyển 1",
          initialChapter: null,
          initialChapterTitle: null,
        })
      ).toBeUndefined();
    });

    it("should allow updating only chapter and chapterTitle without re-sending audioUrl", () => {
      expect(
        buildAudioUpdatePayload({
          baseAudio: undefined,
          isBachThoai: true,
          chapterStr: "1",
          chapterTitleStr: "Quyển 1",
          initialChapter: null,
          initialChapterTitle: null,
        })
      ).toEqual({
        chapter: 1,
        chapterTitle: "Quyển 1",
      });
    });

    it("should return undefined when chapter and chapterTitle have not changed", () => {
      expect(
        buildAudioUpdatePayload({
          baseAudio: undefined,
          isBachThoai: true,
          chapterStr: "2",
          chapterTitleStr: "Quyển 2",
          initialChapter: 2,
          initialChapterTitle: "Quyển 2",
        })
      ).toBeUndefined();
    });

    it("should merge chapter and chapterTitle with uploaded MP3 metadata", () => {
      expect(
        buildAudioUpdatePayload({
          baseAudio: {
            audioUrl: "https://cdn.example.com/ep1.mp3",
            duration: 1800,
            fileSize: 102400,
            mimeType: "audio/mpeg",
          },
          isBachThoai: true,
          chapterStr: "3",
          chapterTitleStr: "Quyển 3",
          initialChapter: 1,
          initialChapterTitle: "Quyển 1",
        })
      ).toEqual({
        audioUrl: "https://cdn.example.com/ep1.mp3",
        duration: 1800,
        fileSize: 102400,
        mimeType: "audio/mpeg",
        chapter: 3,
        chapterTitle: "Quyển 3",
      });
    });
  });

  describe("mergeChapterOptions & getNextChapterNumber", () => {
    it("should merge API chapters with custom chapters, deduplicate, and sort ascending", () => {
      const apiGroups = [
        {
          category: "Bộ 2 quyển",
          categoryId: "cat-2",
          categorySlug: "bo-2",
          total: 27,
          data: [
            { chapter: 3, chapterTitle: "Quyển 3", count: 5 },
            { chapter: 1, chapterTitle: "Quyển 1", count: 22 },
          ],
        },
      ];

      const customChapters = [
        { chapter: 2, chapterTitle: "Quyển 2", isCustom: true },
        { chapter: 3, chapterTitle: "Quyển 3 (Cập nhật)", isCustom: true },
      ];

      expect(mergeChapterOptions(apiGroups, customChapters)).toEqual([
        { chapter: 1, chapterTitle: "Quyển 1", count: 22 },
        { chapter: 2, chapterTitle: "Quyển 2", isCustom: true },
        { chapter: 3, chapterTitle: "Quyển 3 (Cập nhật)", count: 5, isCustom: true },
      ]);
    });

    it("should suggest next chapter number as max + 1 or 1 when empty", () => {
      expect(getNextChapterNumber([])).toBe(1);
      expect(
        getNextChapterNumber([
          { chapter: 1, chapterTitle: "Quyển 1" },
          { chapter: 12, chapterTitle: "Quyển 12" },
        ])
      ).toBe(13);
    });
  });
});
