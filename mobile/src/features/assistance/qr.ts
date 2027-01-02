const QR_PREFIX = 'CAMPUSIA-AR:';
const CODE_FORMAT = /^[A-Z0-9][A-Z0-9-]{1,39}$/;

export function normalizeCode(input: string): string | null {
  const code = input.trim().toUpperCase().replace(/\s+/g, '-');
  return CODE_FORMAT.test(code) ? code : null;
}

export function codeFromQr(data: string): string | null {
  const text = data.trim();
  return text.toUpperCase().startsWith(QR_PREFIX) ? normalizeCode(text.slice(QR_PREFIX.length)) : null;
}
