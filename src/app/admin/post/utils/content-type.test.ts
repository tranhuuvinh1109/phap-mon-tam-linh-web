import { describe, expect, it } from "vitest";
import type { PostItemType } from "@/api/post";
import {
  BACH_THOAI_DEFAULT_THUMBNAIL,
  BACH_THOAI_PHAT_PHAP_ID,
  BACH_THOAI_PHAT_PHAP_SLUG,
  KHAI_THI_DEFAULT_THUMBNAIL,
  KHAI_THI_ID,
  KHAI_THI_SLUG,
} from "@/constants";
import { ContentType } from "@/enums";
import {
  getAdminPostDefaultThumbnail,
  isBachThoaiPhatPhap,
  isBachThoaiPhatPhapCategory,
  isKhaiThiCategory,
} from "./content-type";

describe("content-type utils", () => {
  const khaiThiBachThoaiChildPost = {
    id: "d7678546-360b-494a-b6f9-cb8bc6ac4d2a",
    title:
      '🌈Đọc thuộc "Bạch Thoại Phật Pháp" bản tiếng nước ngoài nhận được sự gia trì có giống bản tiếng Trung không?',
    slug: "doc-thuoc-bach-thoai-phat-phap-ban-tieng-nuoc-ngoai-nhan-duoc-su-gia-tri-co-giong-ban-tieng-trung-khong",
    type: ContentType.NORMAL,
    categoryId: "17dff763-63d2-4275-a14d-b71ac8c055fd",
    audio: null,
    category: {
      id: "17dff763-63d2-4275-a14d-b71ac8c055fd",
      name: "Bạch thoại Phật pháp (Khai thị, Trích đoạn)",
      slug: "bach-thoai-phat-phap-khai-thi-trich-doan",
      parentId: KHAI_THI_ID,
      parent: {
        id: KHAI_THI_ID,
        name: "Khai thị",
        slug: KHAI_THI_SLUG,
        parentId: null,
      },
    },
  } as unknown as PostItemType;

  const bachThoaiChildAudioPost = {
    id: "bt-audio-1",
    title: "BẠCH THOẠI PHẬT PHÁP TẬP 1 QUYỂN 1 (BỘ 12 QUYỂN)",
    slug: "bach-thoai-tap-1-quyen-1",
    type: ContentType.AUDIO,
    categoryId: "child-bo-12-quyen-id",
    audio: {
      audioUrl: "https://cdn.example.com/mp3/tap1.mp3",
    },
    category: {
      id: "child-bo-12-quyen-id",
      name: "Bạch thoại Phật pháp (Bộ 12 quyển)",
      slug: "bach-thoai-phat-phap-bo-12-quyen",
      parentId: BACH_THOAI_PHAT_PHAP_ID,
      parent: {
        id: BACH_THOAI_PHAT_PHAP_ID,
        name: "Bạch thoại Phật pháp",
        slug: BACH_THOAI_PHAT_PHAP_SLUG,
        parentId: null,
      },
    },
  } as unknown as PostItemType;

  describe("isBachThoaiPhatPhap", () => {
    it("should return false for Khai thị child category named 'Bạch thoại Phật pháp (Khai thị, Trích đoạn)'", () => {
      expect(
        isBachThoaiPhatPhap(
          "17dff763-63d2-4275-a14d-b71ac8c055fd",
          "bach-thoai-phat-phap-khai-thi-trich-doan",
          "Bạch thoại Phật pháp (Khai thị, Trích đoạn)",
          KHAI_THI_ID
        )
      ).toBe(false);
    });

    it("should return false for Khai thị child category even when parentId is omitted", () => {
      expect(
        isBachThoaiPhatPhap(
          "17dff763-63d2-4275-a14d-b71ac8c055fd",
          "bach-thoai-phat-phap-khai-thi-trich-doan",
          "Bạch thoại Phật pháp (Khai thị, Trích đoạn)",
          undefined
        )
      ).toBe(false);
    });

    it("should return true for root Bạch thoại Phật pháp and its direct children", () => {
      expect(
        isBachThoaiPhatPhap(
          BACH_THOAI_PHAT_PHAP_ID,
          BACH_THOAI_PHAT_PHAP_SLUG,
          "Bạch thoại Phật pháp",
          null
        )
      ).toBe(true);

      expect(
        isBachThoaiPhatPhap(
          "child-bo-12-quyen-id",
          "bach-thoai-phat-phap-bo-12-quyen",
          "Bạch thoại Phật pháp (Bộ 12 quyển)",
          BACH_THOAI_PHAT_PHAP_ID
        )
      ).toBe(true);
    });

    it("should still return true for Bạch thoại child category by name when parentId is unknown and not Khai thị", () => {
      expect(
        isBachThoaiPhatPhap(
          undefined,
          "bach-thoai-phat-phap-bo-12-quyen",
          "Bạch thoại Phật pháp (Bộ 12 quyển)",
          undefined
        )
      ).toBe(true);
    });
  });

  describe("isBachThoaiPhatPhapCategory & isKhaiThiCategory", () => {
    it("should classify post d7678546-360b-494a-b6f9-cb8bc6ac4d2a as Khai thị (NOT Bạch thoại)", () => {
      expect(isBachThoaiPhatPhapCategory(khaiThiBachThoaiChildPost)).toBe(false);
      expect(isKhaiThiCategory(khaiThiBachThoaiChildPost)).toBe(true);
      expect(getAdminPostDefaultThumbnail(khaiThiBachThoaiChildPost)).toBe(
        KHAI_THI_DEFAULT_THUMBNAIL
      );
    });

    it("should classify Bạch thoại (Bộ 12 quyển) post as Bạch thoại (NOT Khai thị)", () => {
      expect(isBachThoaiPhatPhapCategory(bachThoaiChildAudioPost)).toBe(true);
      expect(isKhaiThiCategory(bachThoaiChildAudioPost)).toBe(false);
      expect(getAdminPostDefaultThumbnail(bachThoaiChildAudioPost)).toBe(
        BACH_THOAI_DEFAULT_THUMBNAIL
      );
    });
  });
});
