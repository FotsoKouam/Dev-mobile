import { DEMO_TOKEN, demoDocumentContent, demoRequest, isDemoToken } from '../../services/demo-backend';

beforeEach(() => jest.useFakeTimers({ doNotFake: ['nextTick'] }));
afterEach(() => jest.useRealTimers());

async function call(path: string, method = 'GET', body?: unknown, query: Record<string, string | number | undefined> = {}) {
  const promise = demoRequest(path, method, body, query);
  await jest.runAllTimersAsync();
  return promise;
}

describe('mode démo', () => {
  it('n’accepte le jeton de démonstration qu’en développement', () => {
    const original = (globalThis as any).__DEV__;
    expect(isDemoToken(DEMO_TOKEN)).toBe(true);
    expect(isDemoToken('autre-jeton')).toBe(false);
    expect(isDemoToken(null)).toBe(false);
    (globalThis as any).__DEV__ = false; // version publiée
    expect(isDemoToken(DEMO_TOKEN)).toBe(false);
    (globalThis as any).__DEV__ = original;
  });

  it('liste les documents, avec recherche par nom', async () => {
    const all = await call('/api/me/documents', 'GET', undefined, { page: 1, limit: 20 });
    expect(all.meta.total).toBe(3);
    const filtered = await call('/api/me/documents', 'GET', undefined, { search: 'réseaux' });
    expect(filtered.data.map((d: any) => d.name)).toEqual(['Réseaux - Résumé.pdf']);
  });

  it('la taille annoncée d’un document correspond à son contenu', async () => {
    const { data } = await call('/api/me/documents');
    for (const d of data) expect(new TextEncoder().encode(demoDocumentContent(d.id)).length).toBe(d.sizeBytes);
  });

  it('le manifeste a une entrée par document', async () => {
    const manifest = await call('/api/me/documents/manifest');
    expect(manifest.items).toHaveLength(3);
  });

  it('recherche des passages et répond à une question avec citations', async () => {
    const passages = await call('/api/search/passages', 'POST', { question: 'tri fusion complexité', limit: 5 });
    expect(passages[0].documentName).toBe('Algorithmique - Cours.pdf');
    const created = await call('/api/conversations', 'POST', {});
    const reply = await call(`/api/conversations/${created.id}/messages`, 'POST', { question: "Qu'est-ce qu'un arbre binaire de recherche ?" });
    expect(reply.assistantMessage.citations.length).toBeGreaterThan(0);
    const detail = await call(`/api/conversations/${created.id}`);
    expect(detail.messages).toHaveLength(2);
  });

  it('la recherche trouve un mot (même court, sans accent) n’importe où dans le texte des documents', async () => {
    const pile = await call('/api/search/passages', 'POST', { question: 'pile', limit: 10 });
    expect(pile.length).toBeGreaterThan(0);
    expect(pile.every((p: any) => p.content.toLowerCase().includes('pile'))).toBe(true);
    expect(pile[0].pageNumber).toBeGreaterThanOrEqual(1);
    const accent = await call('/api/search/passages', 'POST', { question: 'recursivite', limit: 10 });
    expect(accent.some((p: any) => p.content.includes('récursivité'))).toBe(true);
    const none = await call('/api/search/passages', 'POST', { question: 'zzzzqq', limit: 10 });
    expect(none).toEqual([]);
  });

  it('range une conversation dans un dossier et met à jour le compteur', async () => {
    const before = (await call('/api/folders')).find((f: any) => f.id === 'fo-2').conversationCount;
    await call('/api/conversations/cv-2', 'PATCH', { folderId: 'fo-2' });
    const after = (await call('/api/folders')).find((f: any) => f.id === 'fo-2').conversationCount;
    expect(after).toBe(before + 1);
  });

  it('accepte un signalement et refuse une route inconnue', async () => {
    expect((await call('/api/answer-reports', 'POST', { messageId: 'm-2', reason: 'wrong' })).id).toBeTruthy();
    const promise = demoRequest('/api/inconnue', 'GET', undefined, {});
    const assertion = expect(promise).rejects.toMatchObject({ kind: 'notFound' });
    await jest.runAllTimersAsync();
    await assertion;
  });
});

describe('suppression d’une conversation (démo)', () => {
  it('une conversation archivée disparaît de la liste', async () => {
    const before = (await call('/api/conversations')) as { data: { id: string }[] };
    expect(before.data.some((c) => c.id === 'cv-2')).toBe(true);
    await call('/api/conversations/cv-2', 'PATCH', { status: 'archived' });
    const after = (await call('/api/conversations')) as { data: { id: string }[] };
    expect(after.data.some((c) => c.id === 'cv-2')).toBe(false);
  });
});
