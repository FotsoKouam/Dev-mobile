import { File } from 'expo-file-system';
import { currentDb } from './db';

export async function loadDocumentText(documentName: string): Promise<string | null> {
  try {
    const ctx = await currentDb();
    if (!ctx) return null;
    const row = await ctx.db.getFirstAsync<{ local_path: string | null; file_type: string }>(
      'SELECT local_path, file_type FROM documents WHERE name = ? AND local_path IS NOT NULL',
      [documentName],
    );
    if (!row?.local_path || !['txt', 'md'].includes(row.file_type.toLowerCase())) return null;
    return await new File(row.local_path).text();
  } catch {
    return null;
  }
}
