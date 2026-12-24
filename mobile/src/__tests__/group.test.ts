import { groupConversations } from '../features/conversations/group';

const DAY = 86_400_000;
const now = Date.parse('2025-09-15T12:00:00Z');
const at = (days: number) => new Date(now - days * DAY).toISOString();

test('regroupe par ancienneté et trie du plus récent au plus ancien', () => {
  const g = groupConversations(
    [
      { id: 'a', title: 'A', updatedAt: at(3) },
      { id: 'b', title: 'B', updatedAt: at(0) },
      { id: 'c', title: 'C', updatedAt: at(9) },
      { id: 'd', title: 'D', updatedAt: at(30) },
    ],
    now,
  );
  expect(g.recent.map((c) => c.id)).toEqual(['b', 'a']);
  expect(g.lastWeek.map((c) => c.id)).toEqual(['c']);
  expect(g.older.map((c) => c.id)).toEqual(['d']);
});
