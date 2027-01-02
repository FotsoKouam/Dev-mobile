const HEADING =
  /^[ \t]*((?:chapitre|exercice|partie|section|article|annexe|module|séance|tp|td)\s*(?:n°\s*)?(?:\d+|[IVX]+)\b[^\n]{0,60})/imu;

export function passageLocation(content: string, spaceName: string): string {
  return HEADING.exec(content)?.[1]?.trim() || spaceName;
}
