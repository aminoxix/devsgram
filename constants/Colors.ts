/**
 * devsgram's palette: near-monochrome (off-white / near-black) with a single
 * muted accent, hairline borders instead of shadows. No gradients.
 */

const accentLight = '#3B5BDB';
const accentDark = '#7C93FF';

export const Colors = {
  light: {
    text: '#18181B',
    textMuted: '#71717A',
    background: '#FAFAFA',
    surface: '#FFFFFF',
    border: '#E4E4E7',
    tint: accentLight,
    /** Text/icon color for content drawn on top of the accent color. */
    onAccent: '#FFFFFF',
    /** Errors, destructive actions. */
    danger: '#DC2626',
    icon: '#71717A',
    tabIconDefault: '#A1A1AA',
    tabIconSelected: accentLight,
  },
  dark: {
    text: '#F4F4F5',
    textMuted: '#A1A1AA',
    background: '#0A0A0A',
    surface: '#141414',
    border: '#27272A',
    tint: accentDark,
    onAccent: '#FFFFFF',
    danger: '#F87171',
    icon: '#A1A1AA',
    tabIconDefault: '#71717A',
    tabIconSelected: accentDark,
  },
};
