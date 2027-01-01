import { describe, expect, it } from 'vitest';
import { SegmentationService } from '../documents/ingestion/segmentation.service.js';
import { mergeChunksByPage } from './merge-chunks.js';

describe('mergeChunksByPage', () => {
  it('rebuilds the page text from overlapping segments', () => {
    const text = Array.from({ length: 200 }, (_, i) => `Phrase numero ${i}.`).join(' ');
    const chunks = new SegmentationService().segment([{ pageNumber: 2, text }], 800, 100);

    expect(chunks.length).toBeGreaterThan(2);
    expect(mergeChunksByPage(chunks)).toEqual([{ pageNumber: 2, text }]);
  });

  it('keeps pages separate and sorted', () => {
    const pages = mergeChunksByPage([
      { pageNumber: 2, content: 'deux' },
      { pageNumber: 1, content: 'un' },
    ]);
    expect(pages.map((p) => p.pageNumber)).toEqual([1, 2]);
  });
});
