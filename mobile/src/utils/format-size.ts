/** Taille lisible (o, Ko, Mo) : une décimale en dessous de 10 Mo, entier au-delà. */
export interface SizeUnits {
  bytes: string;
  kilobytes: string;
  megabytes: string;
}

export function formatSize(sizeBytes: number, units: SizeUnits): string {
  const bytes = Math.max(0, sizeBytes);
  if (bytes < 1024) return `${Math.round(bytes)} ${units.bytes}`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} ${units.kilobytes}`;
  const mb = bytes / (1024 * 1024);
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} ${units.megabytes}`;
}
