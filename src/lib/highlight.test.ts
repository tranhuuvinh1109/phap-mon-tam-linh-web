import { describe, expect, it } from "vitest";
import { findMatchRanges, highlightInHtml } from "./highlight";

describe("highlight with NFD vs NFC Vietnamese strings", () => {
  it("highlights exact word boundaries without character shift when source text is NFD (like Tập 40 Quyển 2)", () => {
    // Exact NFD title from DB for Tập 40 Quyển 2
    const nfdTitle =
      "BA\u0323CH THOA\u0323I PHA\u0323\u0302T PHA\u0301P TA\u0323\u0302P 40  QUYE\u0302\u0309N 2 (BO\u0323\u0302 12 QUYE\u0302\u0309N)";

    const htmlOut = highlightInHtml(nfdTitle, "quyển 2", "hl");

    // Must highlight the exact substring "QUYỂN 2" without cutting mid-word
    expect(htmlOut).toContain('<mark class="search-highlight hl">QUYỂN 2</mark>');
  });

  it("aligns findMatchRanges 1:1 on NFC normalized text", () => {
    const nfcTitle = "BẠCH THOẠI PHẬT PHÁP TẬP 40  QUYỂN 2 (BỘ 12 QUYỂN)";
    const ranges = findMatchRanges(nfcTitle, "quyển 2");

    expect(ranges.length).toBeGreaterThan(0);
    expect(nfcTitle.slice(ranges[0].start, ranges[0].end)).toBe("QUYỂN 2");
  });
});
