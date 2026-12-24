export type MessageRole = 'user' | 'assistant';

/** sent : confirmé par le serveur ; sending : en cours ; pending : en attente de réseau ; failed : non envoyé. */
export type MessageStatus = 'sent' | 'sending' | 'pending' | 'failed';

export interface Reference {
  id: string;
  documentName: string;
  /** Chapitre, exercice ou espace d'origine du passage. */
  location?: string;
  page?: number;
  excerpt?: string;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  references: Reference[];
  status: MessageStatus;
}

export interface ConversationSummary {
  id: string;
  title: string;
  updatedAt: string;
  subtitle?: string;
  folderId?: string;
}

export interface ConversationDetail extends ConversationSummary {
  messages: ChatMessage[];
}

export interface Folder {
  id: string;
  name: string;
  description?: string;
  color: string;
  conversationCount: number;
}

export interface DocumentItem {
  id: string;
  name: string;
  type: 'pdf' | 'doc' | 'other';
  date: string;
  sizeLabel: string;
}
