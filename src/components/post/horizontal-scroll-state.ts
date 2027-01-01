export interface HorizontalScrollState {
  canScrollLeft: boolean;
  canScrollRight: boolean;
}

/**
 * Computes whether a horizontal scroll container has hidden items to the left or right.
 * Only activates when `itemCount >= 2` and content overflows `clientWidth`.
 */
export function computeHorizontalScrollState(
  scrollLeft: number,
  clientWidth: number,
  scrollWidth: number,
  itemCount: number,
  threshold = 4
): HorizontalScrollState {
  if (
    itemCount < 2 ||
    clientWidth <= 0 ||
    scrollWidth <= clientWidth + threshold
  ) {
    return { canScrollLeft: false, canScrollRight: false };
  }

  return {
    canScrollLeft: scrollLeft > threshold,
    canScrollRight: scrollLeft + clientWidth < scrollWidth - threshold,
  };
}
