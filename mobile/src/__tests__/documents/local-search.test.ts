import * as SecureStore from 'expo-secure-store';
import { __closeAllForTests, currentDb } from '../../offline/db';
import { searchLocalPassages } from '../../offline/local-search';

async function db() {
  await SecureStore.setItemAsync('userId', 'search-user');
  await SecureStore.setItemAsync('userEmail', 'search@example.test');
  const d = (await currentDb())!.db;
  const insert = (msg: string, pos: number, ref: string, name: string, page: number | null, excerpt: string | null) =>
    d.runAsync(
      'INSERT INTO message_refs (message_id, position, ref_id, document_name, location, page, excerpt) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [msg, pos, ref, name, 'Algo', page, excerpt],
    );
  await insert('m1', 0, 'd1', 'Cours_Graphes.pdf', 4, 'Un graphe est un ensemble de sommets et d’arêtes.');
  await insert('m2', 0, 'd1', 'Cours_Graphes.pdf', 4, 'Un graphe est un ensemble de sommets et d’arêtes.');
  await insert('m2', 1, 'd2', 'TD_Arbres.pdf', 2, 'Un arbre est un graphe sans cycle.');
  await insert('m3', 0, 'd3', 'Notes 100%.pdf', null, null);
  return d;
}

afterEach(async () => {
  await __closeAllForTests();
});

describe('recherche locale hors ligne', () => {
  it('trouve par contenu d\'extrait, sans doublon d\'un même passage', async () => {
    const d = await db();
    const res = await searchLocalPassages(d, 'graphe');
    expect(res.map((r) => r.documentName)).toEqual(['Cours_Graphes.pdf', 'TD_Arbres.pdf']);
    expect(res[0].page).toBe(4);
  });

  it('trouve par nom de document, y compris sans extrait', async () => {
    const d = await db();
    expect((await searchLocalPassages(d, 'notes'))[0].documentName).toBe('Notes 100%.pdf');
  });

  it('les caractères spéciaux sont traités comme du texte', async () => {
    const d = await db();
    expect(await searchLocalPassages(d, '100%')).toHaveLength(1);
    expect(await searchLocalPassages(d, '%')).toHaveLength(1);
  });

  it('requête vide ou sans résultat : liste vide', async () => {
    const d = await db();
    expect(await searchLocalPassages(d, '   ')).toEqual([]);
    expect(await searchLocalPassages(d, 'zzz')).toEqual([]);
  });

  it('respecte la limite demandée', async () => {
    const d = await db();
    expect(await searchLocalPassages(d, 'un', 1)).toHaveLength(1);
  });
});
