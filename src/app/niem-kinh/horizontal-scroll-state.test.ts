import { describe, expect, it } from "vitest";
import { computeHorizontalScrollState } from "./horizontal-scroll-state";

describe("computeHorizontalScrollState", () => {
  it("returns false for both directions when fewer than 2 items exist", () => {
    expect(computeHorizontalScrollState(0, 500, 900, 1)).toEqual({
      canScrollLeft: false,
      canScrollRight: false,
    });
    expect(computeHorizontalScrollState(50, 500, 900, 0)).toEqual({
      canScrollLeft: false,
      canScrollRight: false,
    });
  });

  it("returns false for both directions when all items fit inside visible area", () => {
    expect(computeHorizontalScrollState(0, 600, 600, 3)).toEqual({
      canScrollLeft: false,
      canScrollRight: false,
    });
    expect(computeHorizontalScrollState(0, 600, 603, 3)).toEqual({
      canScrollLeft: false,
      canScrollRight: false,
    });
  });

  it("shows only right arrow when overflowing at the beginning", () => {
    expect(computeHorizontalScrollState(0, 500, 800, 4)).toEqual({
      canScrollLeft: false,
      canScrollRight: true,
    });
  });

  it("shows both arrows when scrolled into the middle", () => {
    expect(computeHorizontalScrollState(120, 500, 800, 4)).toEqual({
      canScrollLeft: true,
      canScrollRight: true,
    });
  });

  it("shows only left arrow when scrolled to the end", () => {
    expect(computeHorizontalScrollState(300, 500, 800, 4)).toEqual({
      canScrollLeft: true,
      canScrollRight: false,
    });
  });
});
