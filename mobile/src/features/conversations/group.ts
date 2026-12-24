import type { ConversationSummary } from '../../types/chat';

const DAY = 24 * 60 * 60 * 1000;

export interface ConversationGroups {
  recent: ConversationSummary[];
  lastWeek: ConversationSummary[];
  older: ConversationSummary[];
}

/** Plus récent : < 7 jours ; Semaine dernière : 7 à 14 jours ; au-delà : Plus ancien. Tri décroissant. */
export function groupConversations(list: ConversationSummary[], now: number = Date.now()): ConversationGroups {
  const sorted = [...list].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const groups: ConversationGroups = { recent: [], lastWeek: [], older: [] };
  for (const c of sorted) {
    const age = now - Date.parse(c.updatedAt);
    if (age < 7 * DAY) groups.recent.push(c);
    else if (age < 14 * DAY) groups.lastWeek.push(c);
    else groups.older.push(c);
  }
  return groups;
}
