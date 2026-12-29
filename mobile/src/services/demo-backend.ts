/**
 * Mode démo (développement uniquement) : faux serveur en mémoire pour tester l'application
 * avec Expo Go, sans serveur, sans base de données et sans compte Google.
 *
 * Garde-fous : tout passe par `isDemoToken`, qui exige `__DEV__` (faux dans une version publiée)
 * ET le jeton factice. Une version publiée ne peut donc jamais entrer dans ce mode.
 */
import { ApiError } from './http-error';
import { buildDemoDocument, PAGE_MARKER } from './demo-documents';

export const DEMO_TOKEN = 'demo-token';

export function isDemoToken(token: string | null | undefined): boolean {
  return __DEV__ && token === DEMO_TOKEN;
}

export const DEMO_SESSION = {
  accessToken: DEMO_TOKEN,
  refreshToken: DEMO_TOKEN,
  user: { id: 'demo-user', firstName: 'Élie', lastName: '(démo)', email: 'demo@campusia.local' },
};

interface Passage {
  chunkId: string;
  documentId: string;
  documentName: string;
  spaceId: string;
  spaceName: string;
  pageNumber: number;
  content: string;
}

const encoder = new TextEncoder();

/** Contenu du fichier « téléchargé » d'un document de démonstration. */
export function demoDocumentContent(documentId: string): string {
  const doc = DOCS.find((d) => d.id === documentId);
  const topic = documentId === 'doc-bdd' ? 'bdd' : documentId === 'doc-reseaux' ? 'reseaux' : 'algo';
  return buildDemoDocument(doc?.name ?? documentId, topic, PASSAGES.filter((p) => p.documentId === documentId));
}

/** Texte complet d'un document de démonstration, retrouvé par son nom (affichage d'une référence). */
export function demoDocumentTextByName(name: string): string | null {
  const doc = DOCS.find((d) => d.name === name);
  return doc ? demoDocumentContent(doc.id) : null;
}

const DOC_DEFS = [
  { id: 'doc-algo', name: 'Algorithmique - Cours.pdf', spaceId: 'sp-algo', spaceName: 'Algorithmique', version: 2 },
  { id: 'doc-bdd', name: 'Bases de données - TD.pdf', spaceId: 'sp-bdd', spaceName: 'Bases de données', version: 1 },
  { id: 'doc-reseaux', name: 'Réseaux - Résumé.pdf', spaceId: 'sp-res', spaceName: 'Réseaux', version: 1 },
];

const DOCS = DOC_DEFS.map((d) => ({
  id: d.id,
  name: d.name,
  fileType: 'pdf',
  spaceId: d.spaceId,
  spaceName: d.spaceName,
  versionId: `${d.id}-v${d.version}`,
  versionNumber: d.version,
  mimeType: 'application/pdf',
  sizeBytes: 0,
  checksumSha256: `demo-${d.id}-v${d.version}`,
  updatedAt: '2026-12-20T09:00:00.000Z',
}));
const PASSAGES: Passage[] = [
  { chunkId: 'ch-1', documentId: 'doc-algo', documentName: DOCS[0].name, spaceId: 'sp-algo', spaceName: 'Algorithmique', pageNumber: 4, content: "Un arbre binaire de recherche garde, à gauche d'un nœud, les valeurs plus petites et, à droite, les plus grandes. La recherche coûte O(h), où h est la hauteur de l'arbre." },
  { chunkId: 'ch-2', documentId: 'doc-algo', documentName: DOCS[0].name, spaceId: 'sp-algo', spaceName: 'Algorithmique', pageNumber: 2, content: "Le tri fusion divise le tableau en deux moitiés, les trie puis les fusionne. Sa complexité est O(n log n) dans tous les cas." },
  { chunkId: 'ch-3', documentId: 'doc-bdd', documentName: DOCS[1].name, spaceId: 'sp-bdd', spaceName: 'Bases de données', pageNumber: 3, content: "Une clé primaire identifie de façon unique chaque ligne d'une table. Une clé étrangère référence la clé primaire d'une autre table." },
  { chunkId: 'ch-4', documentId: 'doc-reseaux', documentName: DOCS[2].name, spaceId: 'sp-res', spaceName: 'Réseaux', pageNumber: 5, content: "Le protocole TCP établit une connexion fiable en trois temps (SYN, SYN-ACK, ACK) avant d'échanger des données." },
];

for (const d of DOCS) d.sizeBytes = encoder.encode(demoDocumentContent(d.id)).length;

const NOW = () => new Date().toISOString();
let counter = 100;
const nextId = (prefix: string) => `${prefix}-${++counter}`;

interface DemoMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: { marker: number; chunkId: string; documentId: string; documentName: string; spaceName: string; pageNumber: number }[];
  sources?: Passage[];
  createdAt: string;
}
interface DemoConversation {
  id: string;
  title: string;
  status: string;
  folderId: string | null;
  createdAt: string;
  updatedAt: string;
  messages: DemoMessage[];
}

const cite = (p: Passage, marker: number) => ({
  marker, chunkId: p.chunkId, documentId: p.documentId, documentName: p.documentName, spaceName: p.spaceName, pageNumber: p.pageNumber,
});

const folders = [
  { id: 'fo-1', name: 'Révisions examens', description: 'Algo et bases de données', color: 'blue', conversationCount: 1 },
  { id: 'fo-2', name: 'Projets', description: null as string | null, color: 'green', conversationCount: 0 },
];

const conversations: DemoConversation[] = [
  {
    id: 'cv-1', title: "Arbres binaires de recherche", status: 'active', folderId: 'fo-1',
    createdAt: '2026-12-28T10:00:00.000Z', updatedAt: '2026-12-28T10:02:00.000Z',
    messages: [
      { id: 'm-1', conversationId: 'cv-1', role: 'user', content: "C'est quoi un arbre binaire de recherche ?", createdAt: '2026-12-28T10:00:00.000Z' },
      { id: 'm-2', conversationId: 'cv-1', role: 'assistant', content: "Dans un arbre binaire de recherche, les valeurs plus petites vont à gauche et les plus grandes à droite [1]. La recherche coûte O(h), où h est la hauteur de l'arbre.", citations: [cite(PASSAGES[0], 1)], sources: [PASSAGES[0]], createdAt: '2026-12-28T10:00:05.000Z' },
    ],
  },
  {
    id: 'cv-2', title: 'Clés primaires et étrangères', status: 'active', folderId: null,
    createdAt: '2026-12-20T15:00:00.000Z', updatedAt: '2026-12-20T15:01:00.000Z',
    messages: [
      { id: 'm-3', conversationId: 'cv-2', role: 'user', content: 'Différence entre clé primaire et clé étrangère ?', createdAt: '2026-12-20T15:00:00.000Z' },
      { id: 'm-4', conversationId: 'cv-2', role: 'assistant', content: "La clé primaire identifie chaque ligne d'une table ; la clé étrangère référence la clé primaire d'une autre table [1].", citations: [cite(PASSAGES[2], 1)], sources: [PASSAGES[2]], createdAt: '2026-12-20T15:00:04.000Z' },
    ],
  },
];

const words = (text: string) =>
  text.toLocaleLowerCase('fr').split(/[^a-zàâçéèêëîïôûùüÿœ0-9]+/).filter((w) => w.length >= 4);

/** Minuscules sans accents : « Résumé » et « resume » se valent dans la recherche de démonstration. */
const fold = (text: string) =>
  text.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/**
 * Recherche de démonstration dans TOUT le texte des documents (pas seulement les passages cités) :
 * un mot, même court, retrouve les paragraphes qui le contiennent, avec leur page.
 */
function searchDemoText(query: string, limit: number): Passage[] {
  const terms = fold(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  const results: { p: Passage; score: number }[] = [];
  for (const doc of DOCS) {
    let page = 1;
    demoDocumentContent(doc.id)
      .split('\n')
      .forEach((line, index) => {
        const marker = PAGE_MARKER.exec(line);
        if (marker) {
          page = Number(marker[1]);
          return;
        }
        if (page === 1 && index < 2) return; // titre du document
        const text = line.trim();
        if (!text) return;
        const folded = fold(text);
        const score = terms.filter((term) => folded.includes(term)).length;
        if (score === 0) return;
        results.push({
          score,
          p: {
            chunkId: `${doc.id}-p${page}-${index}`,
            documentId: doc.id,
            documentName: doc.name,
            spaceId: doc.spaceId,
            spaceName: doc.spaceName,
            pageNumber: page,
            content: text,
          },
        });
      });
  }
  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.p);
}

function findPassages(question: string, limit: number): Passage[] {
  const q = new Set(words(question));
  return PASSAGES.map((p) => ({ p, score: words(p.content).filter((w) => q.has(w)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}

const paged = <T,>(items: T[], query: Record<string, string | number | undefined>) => {
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 20);
  return { data: items.slice((page - 1) * limit, page * limit), meta: { page, limit, total: items.length } };
};

const summary = (c: DemoConversation) => ({ id: c.id, title: c.title, status: c.status, folderId: c.folderId, createdAt: c.createdAt, updatedAt: c.updatedAt });
const recount = () => folders.forEach((f) => (f.conversationCount = conversations.filter((c) => c.folderId === f.id).length));
recount();

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Query = Record<string, string | number | undefined>;

/** Répond comme le vrai serveur pour les routes utilisées par l'application. */
export async function demoRequest(path: string, method: string, body: any, query: Query): Promise<any> {
  await pause(150);
  const url = path.replace(/\/+$/, '');

  if (url === '/api/folders') {
    if (method === 'POST') {
      const f = { id: nextId('fo'), name: String(body.name), description: (body.description as string) ?? null, color: String(body.color), conversationCount: 0 };
      folders.push(f);
      return f;
    }
    return folders;
  }

  if (url === '/api/conversations') {
    if (method === 'POST') {
      const c: DemoConversation = { id: nextId('cv'), title: body?.title || 'Nouvelle conversation', status: 'active', folderId: body?.folderId ?? null, createdAt: NOW(), updatedAt: NOW(), messages: [] };
      conversations.unshift(c);
      recount();
      return summary(c);
    }
    const list = conversations.filter((c) => c.status === 'active').filter((c) => !query.folderId || c.folderId === query.folderId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return paged(list.map(summary), query);
  }

  const conv = url.match(/^\/api\/conversations\/([^/]+)(\/messages)?$/);
  if (conv) {
    const c = conversations.find((x) => x.id === decodeURIComponent(conv[1]));
    if (!c) throw new ApiError('notFound', 404);
    if (conv[2]) {
      const question = String(body?.question ?? '');
      const user: DemoMessage = { id: nextId('m'), conversationId: c.id, role: 'user', content: question, createdAt: NOW() };
      const found = findPassages(question, 2);
      await pause(900);
      const assistant: DemoMessage = {
        id: nextId('m'), conversationId: c.id, role: 'assistant', createdAt: NOW(),
        content: found.length
          ? `D'après vos documents : ${found.map((p, i) => `${p.content} [${i + 1}]`).join(' ')}`
          : "Je n'ai pas trouvé de passage correspondant dans vos documents.",
        citations: found.map((p, i) => cite(p, i + 1)),
        sources: found,
      };
      c.messages.push(user, assistant);
      c.updatedAt = assistant.createdAt;
      if (c.title === 'Nouvelle conversation') c.title = question.slice(0, 40);
      return { userMessage: user, assistantMessage: assistant };
    }
    if (method === 'PATCH') {
      if (body?.status === 'archived') c.status = 'archived';
      else c.folderId = body?.folderId ?? null;
      recount();
      return summary(c);
    }
    return { ...summary(c), messages: c.messages };
  }

  if (url === '/api/me/documents/manifest') {
    return { items: DOCS.map((d) => ({ id: d.id, versionId: d.versionId, versionNumber: d.versionNumber, sizeBytes: d.sizeBytes, checksumSha256: d.checksumSha256 })) };
  }
  if (url === '/api/me/documents') {
    const s = String(query.search ?? '').toLocaleLowerCase('fr');
    return paged(DOCS.filter((d) => !s || d.name.toLocaleLowerCase('fr').includes(s)), query);
  }

  if (url === '/api/search/passages') {
    return searchDemoText(String(body?.question ?? ''), Number(body?.limit ?? 10));
  }

  if (url.startsWith('/api/answer-reports/') && method === 'DELETE') return {};
  if (url === '/api/answer-reports') {
    return { id: nextId('rp') };
  }

  throw new ApiError('notFound', 404);
}
