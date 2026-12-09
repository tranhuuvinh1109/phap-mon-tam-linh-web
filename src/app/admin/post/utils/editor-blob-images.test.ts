import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_R2_PUBLIC_URL,
  serializeNiemKinhContent,
  type NiemKinhContentData,
} from "../types/niem-kinh.type";
import {
  extractBlobUrls,
  mergePendingImageMaps,
  uploadAndReplaceBlobImages,
} from "./editor-blob-images";

describe("editor-blob-images utils", () => {
  describe("extractBlobUrls", () => {
    it("should extract unique blob URLs from raw HTML", () => {
      const blobA =
        "blob:https://quantheambotat-pmtl.com/2d1e9f04-a8db-428f-9aa7-3a035e58c3a7";
      const html = `<p><img src="${blobA}"></p><p><img src='${blobA}'></p>`;
      expect(extractBlobUrls(html)).toEqual([blobA]);
    });

    it("should extract exact blob URLs without trailing backslash from JSON-serialized step content", () => {
      const blob1 =
        "blob:https://quantheambotat-pmtl.com/2d1e9f04-a8db-428f-9aa7-3a035e58c3a7";
      const blob2 =
        "blob:https://quantheambotat-pmtl.com/99999999-aaaa-bbbb-cccc-111111111111";

      const stepData: NiemKinhContentData = {
        type: "niem_kinh_steps",
        subtitle: "(Cho người mới)",
        steps: [
          {
            id: "step-1",
            title: "Bước 1",
            content: `<p>Hướng dẫn <img src="${blob1}"></p>`,
          },
          {
            id: "step-2",
            title: "Bước 2",
            content: `<p><img src="${blob2}"></p>`,
          },
        ],
      };

      const serialized = serializeNiemKinhContent(stepData);
      expect(extractBlobUrls(serialized)).toEqual([blob1, blob2]);
    });

    it("should return empty array for empty or blob-free content", () => {
      expect(extractBlobUrls("")).toEqual([]);
      expect(extractBlobUrls(null)).toEqual([]);
      expect(extractBlobUrls("<p>Hello world</p>")).toEqual([]);
    });
  });

  describe("mergePendingImageMaps", () => {
    it("should merge entries from multiple steps without losing previous entries", () => {
      const file1 = new File(["a"], "step1.png", { type: "image/png" });
      const file2 = new File(["b"], "step2.png", { type: "image/png" });

      const map1 = new Map<string, File>([["blob:https://site/1", file1]]);
      const map2 = new Map<string, File>([["blob:https://site/2", file2]]);

      const merged = mergePendingImageMaps(map1, map2);
      expect(merged.size).toBe(2);
      expect(merged.get("blob:https://site/1")).toBe(file1);
      expect(merged.get("blob:https://site/2")).toBe(file2);
    });
  });

  describe("uploadAndReplaceBlobImages", () => {
    it("should upload blob images across all steps and produce valid JSON with public R2 URLs", async () => {
      const blob1 =
        "blob:https://quantheambotat-pmtl.com/2d1e9f04-a8db-428f-9aa7-3a035e58c3a7";
      const blob2 =
        "blob:https://quantheambotat-pmtl.com/11111111-2222-3333-4444-555555555555";

      const file1 = new File(["img1"], "step1.jpg", { type: "image/jpeg" });
      const file2 = new File(["img2"], "step2.png", { type: "image/png" });

      const serialized = serializeNiemKinhContent({
        type: "niem_kinh_steps",
        subtitle: "Hướng dẫn",
        steps: [
          {
            id: "step-1",
            title: "Bước 1",
            content: `<p><img src="${blob1}"></p>`,
          },
          {
            id: "step-2",
            title: "Bước 2",
            content: `<p><img src="${blob2}"></p>`,
          },
        ],
      });

      const uploadImage = vi
        .fn()
        .mockResolvedValueOnce({
          url: "https://account.r2.cloudflarestorage.com/bucket/image/step1.jpg",
          key: "image/step1.jpg",
        })
        .mockResolvedValueOnce({
          url: "https://account.r2.cloudflarestorage.com/bucket/image/step2.png",
          key: "image/step2.png",
        });

      const result = await uploadAndReplaceBlobImages({
        content: serialized,
        pendingImagesMap: new Map([
          [blob1, file1],
          [blob2, file2],
        ]),
        uploadImage,
      });

      expect(uploadImage).toHaveBeenCalledTimes(2);
      expect(result.unresolvedBlobUrls).toEqual([]);
      expect(result.uploadedAttachments).toHaveLength(2);
      expect(result.content).not.toContain("blob:");

      const parsed = JSON.parse(result.content) as NiemKinhContentData;
      expect(parsed.steps[0].content).toBe(
        `<p><img src="${DEFAULT_R2_PUBLIC_URL}/image/step1.jpg"></p>`
      );
      expect(parsed.steps[1].content).toBe(
        `<p><img src="${DEFAULT_R2_PUBLIC_URL}/image/step2.png"></p>`
      );
    });

    it("should report unresolved blob URLs not present in pendingImagesMap", async () => {
      const deadBlob = "blob:https://quantheambotat-pmtl.com/dead-blob-id";
      const html = `<p><img src="${deadBlob}"></p>`;
      const uploadImage = vi.fn();

      const result = await uploadAndReplaceBlobImages({
        content: html,
        pendingImagesMap: new Map(),
        uploadImage,
      });

      expect(uploadImage).not.toHaveBeenCalled();
      expect(result.content).toBe(html);
      expect(result.unresolvedBlobUrls).toEqual([deadBlob]);
    });
  });
});
