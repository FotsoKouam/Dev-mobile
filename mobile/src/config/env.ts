// Environment configuration for the mobile app
// Reads public environment variables injected by Expo at build time.
// Do NOT hard‑code any values here; they must be provided via the
// EXPO_PUBLIC_* variables in the build environment.

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? '';
export const ANDROID_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? '';
/** Adresse e-mail du support (page Aide). Vide : l'utilisateur indique lui-même le destinataire. */
export const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? '';
