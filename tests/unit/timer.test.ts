import { describe, expect, it } from 'vitest';
import { formatTime } from '../../src/lib/timer';

describe('timer formatting', () => {
  it('shows centiseconds without rounding an unfinished second up', () => {
    expect(formatTime(0)).toBe('0.00');
    expect(formatTime(1239)).toBe('1.23');
    expect(formatTime(59999)).toBe('59.99');
    expect(formatTime(60000)).toBe('1:00.00');
    expect(formatTime(125670)).toBe('2:05.67');
  });
});
