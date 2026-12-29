import type { ChatMessage, ConversationDetail, ConversationSummary, Reference } from '../types/chat';
import { apiRequest } from './http';

// ── Formes renvoyées par le backend (voir backend/src/conversations/dto) ───────
interface CitationDto {
  marker: number;
  chunkId: string;
  documentId: string;
  documentName: string;
  spaceName: string;
  pageNumber: number;
}

interface SourceDto {
  chunkId: string;
  documentId: string;
  documentName: string;
  spaceId: string;
  spaceName: string;
  pageNumber: number;
  content: string;
}

interface MessageDto {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: CitationDto[] | null;
  sources?: SourceDto[] | null;
  createdAt: string;
}

interface ConversationDto {
  id: string;
  title: string;
  status: string;
  /** Absent sur un serveur antérieur aux dossiers. */
  folderId?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ConversationDetailDto extends ConversationDto {
  messages: MessageDto[];
}

interface ConversationListDto {
  data: ConversationDto[];
  meta: { page: number; limit: number; total: number };
}

interface PostMessageDto {
  userMessage: MessageDto;
  assistantMessage: MessageDto;
}

// ── Conversion vers le modèle de l'app ────────────────────────────────────────

/** Références = passages cités (citations ↔ sources par chunkId) ; à défaut, toutes les sources. */
export function toReferences(dto: Pick<MessageDto, 'citations' | 'sources'>): Reference[] {
  const sources = dto.sources ?? [];
  const citations = dto.citations ?? [];
  const sourceById = new Map(sources.map((s) => [s.chunkId, s]));
  const seen = new Set<string>();
  const refs: Reference[] = [];

  const push = (chunkId: string, documentName: string, spaceName: string, page: number) => {
    if (seen.has(chunkId)) return;
    seen.add(chunkId);
    refs.push({
      id: chunkId,
      documentName,
      location: spaceName || undefined,
      page,
      excerpt: sourceById.get(chunkId)?.content,
    });
  };

  if (citations.length > 0) {
    [...citations]
      .sort((a, b) => a.marker - b.marker)
      .forEach((c) => push(c.chunkId, c.documentName, c.spaceName, c.pageNumber));
  } else {
    sources.forEach((s) => push(s.chunkId, s.documentName, s.spaceName, s.pageNumber));
  }
  return refs;
}

export function toChatMessage(dto: MessageDto): ChatMessage {
  return {
    id: dto.id,
    role: dto.role,
    content: dto.content,
    createdAt: dto.createdAt,
    references: dto.role === 'assistant' ? toReferences(dto) : [],
    status: 'sent',
  };
}

function toSummary(dto: ConversationDto): ConversationSummary {
  const summary: ConversationSummary = { id: dto.id, title: dto.title, updatedAt: dto.updatedAt };
  if (dto.folderId) summary.folderId = dto.folderId;
  return summary;
}

// ── Appels ────────────────────────────────────────────────────────────────────

/** POST /api/conversations { title?, folderId? } → 201 (404 si le dossier n'est pas à l'utilisateur) */
export async function createConversation(title?: string, folderId?: string): Promise<ConversationSummary> {
  const body: { title?: string; folderId?: string } = {};
  if (title) body.title = title;
  if (folderId) body.folderId = folderId;
  const dto = await apiRequest<ConversationDto>('/api/conversations', { method: 'POST', body });
  return toSummary(dto);
}

/** GET /api/conversations?page=&limit=[&folderId=] → 200 (404 si le dossier n'est pas à l'utilisateur) */
export async function listConversations(
  page = 1,
  limit = 20,
  folderId?: string,
): Promise<{ items: ConversationSummary[]; total: number }> {
  const dto = await apiRequest<ConversationListDto>('/api/conversations', { query: { page, limit, folderId } });
  return { items: dto.data.map(toSummary), total: dto.meta.total };
}

/** PATCH /api/conversations/:id { folderId } → 200 ; null = « Sans dossier ». */
export async function moveConversation(id: string, folderId: string | null): Promise<ConversationSummary> {
  const dto = await apiRequest<ConversationDto>(`/api/conversations/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { folderId },
  });
  return toSummary(dto);
}

/** PATCH /api/conversations/:id { status: 'archived' } → 200 : suppression (archivage) côté serveur. */
export async function archiveConversation(id: string): Promise<void> {
  await apiRequest<ConversationDto>(`/api/conversations/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { status: 'archived' },
  });
}

/** GET /api/conversations/:id → 200 (404 si introuvable) */
export async function getConversation(id: string): Promise<ConversationDetail> {
  const dto = await apiRequest<ConversationDetailDto>(`/api/conversations/${encodeURIComponent(id)}`);
  return { ...toSummary(dto), messages: dto.messages.map(toChatMessage) };
}

/** POST /api/conversations/:id/messages { question } (3 à 500 caractères) → 201 */
export async function postMessage(
  id: string,
  question: string,
): Promise<{ userMessage: ChatMessage; assistantMessage: ChatMessage }> {
  const dto = await apiRequest<PostMessageDto>(`/api/conversations/${encodeURIComponent(id)}/messages`, {
    method: 'POST',
    body: { question },
  });
  return { userMessage: toChatMessage(dto.userMessage), assistantMessage: toChatMessage(dto.assistantMessage) };
}
