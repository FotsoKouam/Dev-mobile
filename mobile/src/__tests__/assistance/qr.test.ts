import { codeFromQr, normalizeCode } from '../../features/assistance/qr';

describe('QR codes des objets', () => {
  it('lit le code d’un QR code CampusIA, sans tenir compte de la casse', () => {
    expect(codeFromQr('CAMPUSIA-AR:PROJ-A12')).toBe('PROJ-A12');
    expect(codeFromQr(' campusia-ar:proj-a12 ')).toBe('PROJ-A12');
  });
  it('refuse les autres QR codes et les codes mal formés', () => {
    expect(codeFromQr('https://example.com')).toBeNull();
    expect(codeFromQr('CAMPUSIA-AR:')).toBeNull();
    expect(normalizeCode('../users')).toBeNull();
    expect(normalizeCode('proj a12')).toBe('PROJ-A12');
  });
});
