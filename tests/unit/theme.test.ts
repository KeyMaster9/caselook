import { describe, expect, it } from 'vitest';
import { isThemePreference, resolveTheme, themeBackgrounds } from '../../src/lib/theme';

describe('neutral interface themes', () => {
  it('resolves device mode without overriding explicit light or dark preferences', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('accepts only supported themes and uses neutral backgrounds', () => {
    expect(isThemePreference('light')).toBe(true);
    expect(isThemePreference('dark')).toBe(true);
    expect(isThemePreference('system')).toBe(true);
    expect(isThemePreference('blue')).toBe(false);
    expect(isThemePreference(null)).toBe(false);
    expect(themeBackgrounds).toEqual({ dark: '#101010', light: '#f6f6f6' });
  });
});
