import type { Href } from 'expo-router';
import type { DrawerDestination } from '../components/ui/AppDrawer';

export const routes = {
  login: '/login' as Href,
  loading: '/loading' as Href,
  chat: '/chat' as Href,
  chatConversation: (id: string) => `/chat/${id}` as Href,
  conversations: '/conversations' as Href,
  documents: '/documents' as Href,
  search: '/search' as Href,
  saved: '/chat/saved' as Href,
  reference: (r: { name: string; location?: string; page?: number; excerpt?: string; documentId?: string }) =>
    `/reference?name=${encodeURIComponent(r.name)}&location=${encodeURIComponent(r.location ?? '')}&page=${r.page ?? ''}&excerpt=${encodeURIComponent(r.excerpt ?? '')}${r.documentId ? `&documentId=${encodeURIComponent(r.documentId)}` : ''}` as Href,
  assistance: '/assistance' as Href,
  interventions: '/assistance/history' as Href,
  intervention: (id: string) => `/assistance/${encodeURIComponent(id)}` as Href,
  newFolder: '/conversations/new-folder' as Href,
  folder: (id: string) => `/conversations/folder/${id}` as Href,
  newChatInFolder: (folderId: string) => `/chat?folderId=${encodeURIComponent(folderId)}` as Href,
  profile: '/profile' as Href,
  profileFromSettings: '/profile?from=settings' as Href,
  settings: '/profile/settings' as Href,
  settingsFromProfile: '/profile/settings?from=profile' as Href,
  notifications: '/profile/notifications' as Href,
  help: '/profile/help' as Href,
  helpGuide: '/profile/help-guide' as Href,
  helpFaq: '/profile/help-faq' as Href,
  helpContact: '/profile/help-contact' as Href,
  helpTerms: '/profile/help-terms' as Href,
  helpLegal: '/profile/help-legal' as Href,
};

export const drawerRoutes: Record<DrawerDestination, Href> = {
  conversations: routes.conversations,
  documents: routes.documents,
  search: routes.search,
  saved: routes.saved,
  assistance: routes.assistance,
  settings: routes.settings,
  help: routes.help,
};
