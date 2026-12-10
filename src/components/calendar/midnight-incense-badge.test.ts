import { describe, expect, it } from 'vitest';
import { formatMidnightIncenseText } from './midnight-incense-badge';

describe('formatMidnightIncenseText', () => {
  it('returns null when value is null or undefined', () => {
    expect(formatMidnightIncenseText(null)).toBeNull();
    expect(formatMidnightIncenseText(undefined)).toBeNull();
  });

  it('returns allowed message when true', () => {
    expect(formatMidnightIncenseText(true)).toBe(
      'Được phép Thắp đầu hương lúc 0 giờ',
    );
  });

  it('returns disallowed message when false', () => {
    expect(formatMidnightIncenseText(false)).toBe(
      'Không được phép Thắp đầu hương lúc 0 giờ',
    );
  });
});
