import { formatSize } from '../../utils/format-size';

const units = { bytes: 'o', kilobytes: 'Ko', megabytes: 'Mo' };

describe('formatSize', () => {
  it.each([
    [0, '0 o'],
    [999, '999 o'],
    [1024, '1 Ko'],
    [150 * 1024, '150 Ko'],
    [1.5 * 1024 * 1024, '1.5 Mo'],
    [25 * 1024 * 1024, '25 Mo'],
    [-5, '0 o'],
  ])('%d octets → %s', (size, expected) => {
    expect(formatSize(size, units)).toBe(expected);
  });
});
