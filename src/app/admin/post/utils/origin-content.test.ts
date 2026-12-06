import { describe, expect, it } from "vitest";
import { buildOriginHtml, syncOriginInContent } from "./origin-content";

describe("origin-content utils", () => {
  describe("buildOriginHtml", () => {
    it("should return empty string for empty or whitespace origin", () => {
      expect(buildOriginHtml("")).toBe("");
      expect(buildOriginHtml("   ")).toBe("");
    });

    it("should build canonical origin HTML with color before background-color", () => {
      expect(buildOriginHtml("  Wenda20200101  ")).toBe(
        '<p><strong style="color: rgb(41, 41, 41); background-color: rgb(255, 255, 255);">Wenda20200101</strong></p>'
      );
    });

    it("should escape HTML special characters in origin text", () => {
      expect(buildOriginHtml('Pháp Hội <2020> & "Hỏi Đáp"')).toBe(
        '<p><strong style="color: rgb(41, 41, 41); background-color: rgb(255, 255, 255);">Pháp Hội &lt;2020&gt; &amp; &quot;Hỏi Đáp&quot;</strong></p>'
      );
    });
  });

  describe("syncOriginInContent", () => {
    const bodyHtml = "<p>Nội dung bài viết chính.</p>";

    it("should replace origin when CSS order is legacy (background-color before color)", () => {
      const existing = `<p><strong style="background-color: rgb(255, 255, 255); color: rgb(41, 41, 41);">Nguồn cũ</strong></p>${bodyHtml}`;
      const result = syncOriginInContent(existing, "Nguồn mới", "Nguồn cũ");
      expect(result).toBe(`${buildOriginHtml("Nguồn mới")}${bodyHtml}`);
    });

    it("should replace origin after Quill reorders CSS (color before background-color) and converts spaces to &nbsp;", () => {
      const quillNormalized = `<p><strong style="color: rgb(41, 41, 41); background-color: rgb(255, 255, 255);">Nguồn&nbsp;cũ</strong></p>${bodyHtml}`;
      const result = syncOriginInContent(
        quillNormalized,
        "Nguồn mới",
        "Nguồn cũ"
      );
      expect(result).toBe(`${buildOriginHtml("Nguồn mới")}${bodyHtml}`);
    });

    it("should replace origin using hex color values or nested span tags", () => {
      const hexSpanHtml = `<p><span style="color: #292929; background-color: #ffffff;"><strong>Nguồn cũ</strong></span></p>${bodyHtml}`;
      const result = syncOriginInContent(hexSpanHtml, "Nguồn mới");
      expect(result).toBe(`${buildOriginHtml("Nguồn mới")}${bodyHtml}`);
    });

    it("should replace legacy unstyled bold origin paragraph when previousOrigin matches", () => {
      const legacyPlainBold = `<p><strong>Wenda20190512&nbsp;01:23</strong></p>${bodyHtml}`;
      const result = syncOriginInContent(
        legacyPlainBold,
        "Wenda20200601 05:00",
        "Wenda20190512 01:23"
      );
      expect(result).toBe(
        `${buildOriginHtml("Wenda20200601 05:00")}${bodyHtml}`
      );
    });

    it("should remove leading origin paragraph when newOrigin is cleared", () => {
      const quillNormalized = `<p><strong style="color: rgb(41, 41, 41); background-color: rgb(255, 255, 255);">Nguồn&nbsp;cũ</strong></p>${bodyHtml}`;
      const result = syncOriginInContent(quillNormalized, "", "Nguồn cũ");
      expect(result).toBe(bodyHtml);
    });

    it("should prepend origin when content has no existing origin line", () => {
      const result = syncOriginInContent(bodyHtml, "Khai thị Sư Phụ");
      expect(result).toBe(`${buildOriginHtml("Khai thị Sư Phụ")}${bodyHtml}`);
    });

    it("should not duplicate origin if first paragraph already matches newOrigin text", () => {
      const alreadyHasOrigin = `<p><strong>Khai thị Sư Phụ</strong></p>${bodyHtml}`;
      const result = syncOriginInContent(alreadyHasOrigin, "Khai thị Sư Phụ");
      expect(result).toBe(`${buildOriginHtml("Khai thị Sư Phụ")}${bodyHtml}`);
    });

    it("should NOT overwrite a real Q&A first paragraph that only has a bold prefix", () => {
      const qaParagraph = `<p><strong style="color: rgb(41, 41, 41); background-color: rgb(255, 255, 255);">Hỏi:</strong> Xin hỏi Sư Phụ về việc niệm kinh.</p>`;
      const result = syncOriginInContent(qaParagraph, "Wenda2020");
      expect(result).toBe(`${buildOriginHtml("Wenda2020")}${qaParagraph}`);
    });

    it("should NOT overwrite a paragraph containing <br> with body content", () => {
      const multiLineParagraph = `<p><strong style="color: rgb(41, 41, 41); background-color: rgb(255, 255, 255);">Tiêu đề</strong><br/>Nội dung tiếp theo</p>`;
      const result = syncOriginInContent(multiLineParagraph, "Wenda2020");
      expect(result).toBe(
        `${buildOriginHtml("Wenda2020")}${multiLineParagraph}`
      );
    });

    it("should not modify structured niem_kinh_steps JSON content", () => {
      const stepJson = JSON.stringify({
        type: "niem_kinh_steps",
        subtitle: "Hướng dẫn",
        steps: [{ id: "1", title: "Bước 1", content: "<p>Nội dung</p>" }],
      });
      expect(syncOriginInContent(stepJson, "Nguồn mới")).toBe(stepJson);
    });

    it("should handle empty content cleanly", () => {
      expect(syncOriginInContent("", "Nguồn mới")).toBe(
        buildOriginHtml("Nguồn mới")
      );
      expect(syncOriginInContent("", "")).toBe("");
    });
  });
});
