import { describe, expect, it } from "vitest";
import {
  DEFAULT_R2_PUBLIC_URL,
  buildPublicR2ImageUrl,
  extractStepImageButtonIdsFromHtml,
  parseNiemKinhContent,
  removeStepImageButtonHtml,
  serializeNiemKinhContent,
  updateStepImageButtonHtml,
  type NiemKinhContentData,
  type NiemKinhStepImageButton,
} from "./niem-kinh.type";

describe("niem-kinh.type helpers", () => {
  describe("parseNiemKinhContent & serializeNiemKinhContent", () => {
    it("should parse legacy step JSON without imageButtons (backward compatible)", () => {
      const legacyJson = JSON.stringify({
        type: "niem_kinh_steps",
        subtitle: "(Cho người mới bắt đầu)",
        steps: [
          {
            id: "step-1",
            title: "Bước 1",
            content: "<p>Niệm 7 biến</p>",
          },
        ],
      });

      const parsed = parseNiemKinhContent(legacyJson);
      expect(parsed).toEqual({
        type: "niem_kinh_steps",
        subtitle: "(Cho người mới bắt đầu)",
        steps: [
          {
            id: "step-1",
            title: "Bước 1",
            content: "<p>Niệm 7 biến</p>",
          },
        ],
      });
    });

    it("should preserve 1 and multiple imageButtons with multiple images and captions", () => {
      const data: NiemKinhContentData = {
        type: "niem_kinh_steps",
        subtitle: "Hướng dẫn",
        steps: [
          {
            id: "step-1",
            title: "Bước 1",
            content:
              '<p>Đọc kinh <span class="ql-step-image-btn" data-step-btn-id="btn-1" data-step-btn-title="Mở để xem kinh" data-step-btn-count="2"><span contenteditable="false">Mở để xem kinh</span></span></p>',
            imageButtons: [
              {
                id: "btn-1",
                title: "Mở để xem kinh",
                images: [
                  {
                    id: "img-1",
                    url: "https://cdn.example.com/kinh-1.jpg",
                    caption: "Trang 1",
                  },
                  {
                    id: "img-2",
                    url: "https://cdn.example.com/kinh-2.jpg",
                  },
                ],
              },
              {
                id: "btn-2",
                title: "Xem hình hướng dẫn",
                images: [
                  {
                    id: "img-3",
                    url: "https://cdn.example.com/hd.png",
                  },
                ],
              },
            ],
          },
        ],
      };

      const serialized = serializeNiemKinhContent(data);
      const parsed = parseNiemKinhContent(serialized);

      expect(parsed).toEqual(data);
    });

    it("should filter malformed imageButtons and invalid image entries safely", () => {
      const raw = {
        type: "niem_kinh_steps",
        steps: [
          {
            id: "step-1",
            title: "Bước 1",
            content: "<p>Test</p>",
            imageButtons: [
              {
                id: "",
                title: "Missing id",
                images: [{ id: "1", url: "https://cdn.example.com/a.jpg" }],
              },
              {
                id: "btn-empty-title",
                title: "   ",
                images: [{ id: "1", url: "https://cdn.example.com/a.jpg" }],
              },
              {
                id: "btn-no-valid-images",
                title: "No valid images",
                images: [{ id: "1", url: "   " }, null],
              },
              {
                id: "btn-valid",
                title: "  Mở để xem kinh  ",
                images: [
                  { url: "https://cdn.example.com/valid.jpg", caption: "  Trang 1  " },
                  { id: "bad", url: "" },
                ],
              },
            ],
          },
        ],
      };

      const parsed = parseNiemKinhContent(raw);
      expect(parsed?.steps[0].imageButtons).toEqual([
        {
          id: "btn-valid",
          title: "Mở để xem kinh",
          images: [
            {
              id: "btn-valid-img-1",
              url: "https://cdn.example.com/valid.jpg",
              caption: "Trang 1",
            },
          ],
        },
      ]);
    });
  });

  describe("HTML step button helpers", () => {
    const sampleHtml =
      '<p>Bước 1: <span class="ql-step-image-btn" data-step-btn-id="btn-1" data-step-btn-title="Mở để xem kinh" data-step-btn-count="2" role="button" tabindex="0">\ufeff<span contenteditable="false">Mở để xem kinh</span>\ufeff</span> sau đó <span class="ql-step-image-btn" data-step-btn-id="btn-2" data-step-btn-title="Xem ảnh mẫu" data-step-btn-count="1"><span contenteditable="false">Xem ảnh mẫu</span></span></p>';

    it("should extract unique button IDs in order", () => {
      expect(extractStepImageButtonIdsFromHtml(sampleHtml)).toEqual([
        "btn-1",
        "btn-2",
      ]);
      expect(extractStepImageButtonIdsFromHtml("")).toEqual([]);
    });

    it("should update embedded button title and count accurately with nested spans", () => {
      const updatedBtn: NiemKinhStepImageButton = {
        id: "btn-1",
        title: 'Xem "Kinh Mới" & <Chú>',
        images: [
          { id: "i1", url: "https://cdn.example.com/1.jpg" },
          { id: "i2", url: "https://cdn.example.com/2.jpg" },
          { id: "i3", url: "https://cdn.example.com/3.jpg" },
        ],
      };

      const result = updateStepImageButtonHtml(sampleHtml, updatedBtn);

      expect(result).toContain(
        'data-step-btn-title="Xem &quot;Kinh Mới&quot; &amp; &lt;Chú&gt;"'
      );
      expect(result).toContain('data-step-btn-count="3"');
      expect(result).toContain(
        '<span contenteditable="false">Xem "Kinh Mới" &amp; &lt;Chú&gt;</span>'
      );
      expect(result).toContain('data-step-btn-id="btn-2"');
      expect(result).toContain("Xem ảnh mẫu");
    });

    it("should remove embedded button cleanly without corrupting surrounding HTML", () => {
      const result = removeStepImageButtonHtml(sampleHtml, "btn-1");
      expect(result).not.toContain('data-step-btn-id="btn-1"');
      expect(result).not.toContain("Mở để xem kinh");
      expect(result).toContain('data-step-btn-id="btn-2"');
      expect(result).toContain("<p>Bước 1:  sau đó ");
    });
  });

  describe("buildPublicR2ImageUrl", () => {
    it("should attach DEFAULT_R2_PUBLIC_URL when key is provided", () => {
      expect(
        buildPublicR2ImageUrl(
          "https://account.r2.cloudflarestorage.com/venn-tran/image/kinh-1.jpg",
          "/image/kinh-1.jpg"
        )
      ).toBe(`${DEFAULT_R2_PUBLIC_URL}/image/kinh-1.jpg`);
    });

    it("should support custom publicBaseUrl and strip trailing slashes", () => {
      expect(
        buildPublicR2ImageUrl(
          "",
          "image/kinh-2.jpg",
          "https://media.custom.com/"
        )
      ).toBe("https://media.custom.com/image/kinh-2.jpg");
    });

    it("should prepend public R2 domain for relative keys without key argument", () => {
      expect(buildPublicR2ImageUrl("image/kinh-3.png")).toBe(
        `${DEFAULT_R2_PUBLIC_URL}/image/kinh-3.png`
      );
    });

    it("should rewrite private r2.cloudflarestorage.com URLs to public R2 domain when no key", () => {
      expect(
        buildPublicR2ImageUrl(
          "https://a0fa685290f0fb204795ebd60373a320.r2.cloudflarestorage.com/venn-tran/image/kinh-4.webp"
        )
      ).toBe(`${DEFAULT_R2_PUBLIC_URL}/image/kinh-4.webp`);
    });

    it("should preserve existing public CDN or non-R2 HTTPS URLs unchanged when no key", () => {
      expect(
        buildPublicR2ImageUrl(
          "https://cdn.quantheambotat-pmtl.com/image/kinh-5.jpg"
        )
      ).toBe("https://cdn.quantheambotat-pmtl.com/image/kinh-5.jpg");
      expect(
        buildPublicR2ImageUrl("https://other-cdn.example.com/pic.jpg")
      ).toBe("https://other-cdn.example.com/pic.jpg");
    });
  });
});
