const HEADING =
  /^[ \t]*((?:chapitre|exercice|partie|section|article|annexe|module|séance|tp|td)\s*(?:n°\s*)?(?:\d+|[IVX]+)\b[^\n]{0,60})/imu;

/** « Lieu » d'un passage : titre (chapitre, exercice...) s'il est présent, sinon le nom de l'espace. */
export function passageLocation(content: string, spaceName: string): string {
  return HEADING.exec(content)?.[1]?.trim() || spaceName;
}
