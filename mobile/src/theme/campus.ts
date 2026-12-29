import { Platform } from 'react-native';

/**
 * Palettes CampusIA (claire et sombre), mêmes clés dans les deux.
 * Tout texte respecte le contraste WCAG AA (≥ 4,5:1) sur les fonds prévus pour lui
 * (vérifié par src/__tests__/theme/theme.test.tsx) :
 * - text, textMuted, textBody, brand, accentText, danger (icônes), dangerText (texte) : sur background, surface ou cream ;
 * - brand : aussi sur tagBg ;
 * - onNavy, onNavyMuted : sur navy, navyMid, panel et panelActive ;
 * - warningText : sur warningBg et accentSoft.
 * L'orange vif `accent` sert de décor (ou de titre sur fond sombre) ; pour du texte orange
 * sur fond clair, utiliser `accentText`.
 */
export interface Palette {
  /** Texte et icônes de marque posés sur background / surface. */
  brand: string;
  /** Remplissage principal (boutons, avatar, bulle utilisateur) ; texte : onNavy. */
  navy: string;
  /** Remplissage secondaire (bulle en attente). */
  navyMid: string;
  /** Décor profond (écran de démarrage). */
  navyDeep: string;
  /** Fond du tiroir de navigation et zone active. */
  panel: string;
  panelActive: string;
  onNavy: string;
  onNavyMuted: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  cream: string;
  background: string;
  surface: string;
  border: string;
  text: string;
  textMuted: string;
  textBody: string;
  tagBg: string;
  online: string;
  offline: string;
  danger: string;
  /** Fond pâle des pastilles d'icône rouges (documents PDF). */
  dangerSoft: string;
  /** Rouge pour le texte (contraste 4,5:1 sur surface et background). */
  dangerText: string;
  warningBg: string;
  warningText: string;
  /** Voile derrière les menus et feuilles. */
  scrim: string;
  /** Écran de démarrage : fond et vagues décoratives. */
  splashBg: string;
  decorSoft: string;
  decorSofter: string;
  dotInactive: string;
}

export const lightPalette: Palette = {
  brand: '#13263F',
  navy: '#13263F',
  navyMid: '#163A5F',
  navyDeep: '#0D2744',
  panel: '#001F3F',
  panelActive: '#163A5F',
  onNavy: '#FFFFFF',
  onNavyMuted: '#CBD5E1',
  accent: '#F5A623',
  accentText: '#B45309',
  accentSoft: '#FBE3AE',
  cream: '#FBF8F1',
  background: '#F5F6FA',
  surface: '#FFFFFF',
  border: '#E5E7EB',
  text: '#111827',
  textMuted: '#4A6078',
  textBody: '#374151',
  tagBg: '#DCE6F2',
  online: '#16A34A',
  offline: '#DC2626',
  danger: '#D64545',
  dangerSoft: '#FDECEC',
  dangerText: '#B93636',
  warningBg: '#FEF3C7',
  warningText: '#78350F',
  scrim: 'rgba(0,31,63,0.35)',
  splashBg: '#EDF2F7',
  decorSoft: '#D0DCE8',
  decorSofter: '#B8C9DC',
  dotInactive: '#D1D5DB',
};

export const darkPalette: Palette = {
  brand: '#A9C7EC',
  navy: '#2D5A8E',
  navyMid: '#24496F',
  navyDeep: '#0D2744',
  panel: '#0F1A2B',
  panelActive: '#1F3A5C',
  onNavy: '#FFFFFF',
  onNavyMuted: '#DCE4EE',
  accent: '#F5A623',
  accentText: '#FBBF24',
  accentSoft: '#3A2C10',
  cream: '#0F1828',
  background: '#0B1220',
  surface: '#162033',
  border: '#2A3649',
  text: '#F3F4F6',
  textMuted: '#AEB8C6',
  textBody: '#D6DCE4',
  tagBg: '#1F3350',
  online: '#4ADE80',
  offline: '#F87171',
  danger: '#F87171',
  dangerSoft: '#3A1F24',
  dangerText: '#F87171',
  warningBg: '#3A2C10',
  warningText: '#FCD9A0',
  scrim: 'rgba(0,0,0,0.6)',
  splashBg: '#0B1220',
  decorSoft: '#1A2638',
  decorSofter: '#22324A',
  dotInactive: '#3A4658',
};

/**
 * Couleurs de dossier : ce sont des données enregistrées sur le serveur (#RRGGBB),
 * identiques quel que soit le thème. `onColor` : couleur de l'icône posée dessus.
 */
export const FOLDER_COLORS = {
  navy: { hex: '#13263F', onColor: '#FFFFFF' },
  orange: { hex: '#F5A623', onColor: '#13263F' },
  green: { hex: '#15803D', onColor: '#FFFFFF' },
  red: { hex: '#D64545', onColor: '#FFFFFF' },
  light: { hex: '#DCE6F2', onColor: '#001F3F' },
} as const;

export type FolderColorKey = keyof typeof FOLDER_COLORS;

/** Couleur d'icône lisible sur une couleur de dossier quelconque. */
export function onFolderColor(hex: string): string {
  const known = Object.values(FOLDER_COLORS).find((c) => c.hex.toLowerCase() === hex.toLowerCase());
  return known?.onColor ?? '#FFFFFF';
}

export const fonts = {
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
  sans: Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' }),
} as const;

/** Taille minimale d'une zone tactile (px). */
export const TOUCH_MIN = 44;

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;
