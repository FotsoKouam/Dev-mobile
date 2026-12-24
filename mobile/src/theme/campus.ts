import { Platform } from 'react-native';

/**
 * Palette CampusIA, alignée sur les écrans existants (splash, onboarding, login).
 * Les textes utilisent des couleurs qui respectent le contraste WCAG AA (≥ 4,5:1)
 * sur fond blanc ou crème. L'orange vif (#F59E0B) sert de décor uniquement ;
 * pour du texte orange, utiliser `accentText`.
 */
export const palette = {
  navy: '#001F3F',
  navyMid: '#163A5F',
  navyDeep: '#0D2744',
  accent: '#F59E0B',
  accentText: '#B45309',
  accentSoft: '#FDEBC8',
  cream: '#FBF8F1',
  background: '#F5F6FA',
  surface: '#FFFFFF',
  border: '#E5E7EB',
  text: '#111827',
  textMuted: '#4B5563',
  onNavy: '#FFFFFF',
  onNavyMuted: '#CBD5E1',
  online: '#16A34A',
  offline: '#DC2626',
  danger: '#B91C1C',
  warningBg: '#FEF3C7',
  warningText: '#78350F',
  folderGreen: '#15803D',
  folderRed: '#DC2626',
  folderLight: '#DCE6F2',
} as const;

export const fonts = {
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
  sans: Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' }),
} as const;

/** Taille minimale d'une zone tactile (px). */
export const TOUCH_MIN = 44;

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;
