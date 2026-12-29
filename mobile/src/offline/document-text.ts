import { File } from 'expo-file-system';
import { demoDocumentTextByName, isDemoToken } from '../services/demo-backend';
import { getAccessToken } from '../services/session';
import { currentDb } from './db';

/**
 * Texte d'un document pour l'afficher avec le passage cité surligné.
 * Disponible pour les documents texte déjà téléchargés (et les documents de démonstration) ;
 * un PDF n'est pas lisible ici : l'écran se contente alors du passage cité.
 */
export async function loadDocumentText(documentName: string): Promise<string | null> {
  try {
    if (isDemoToken(await getAccessToken())) return demoDocumentTextByName(documentName);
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
