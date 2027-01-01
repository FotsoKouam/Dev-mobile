import type { Href } from 'expo-router';
import type { DrawerDestination } from '../components/ui/AppDrawer';

// Chemins centralisés (le groupe (app) n'apparaît pas dans l'URL).
export const routes = {
  login: '/login' as Href,
  loading: '/loading' as Href,
  chat: '/chat' as Href,
  chatConversation: (id: string) => `/chat/${id}` as Href,
  conversations: '/conversations' as Href,
  documents: '/documents' as Href,
  search: '/search' as Href,
  saved: '/chat/saved' as Href,
  /** Passage cité, ouvert dans son document. */
  reference: (r: { name: string; location?: string; page?: number; excerpt?: string }) =>
    `/reference?name=${encodeURIComponent(r.name)}&location=${encodeURIComponent(r.location ?? '')}&page=${r.page ?? ''}&excerpt=${encodeURIComponent(r.excerpt ?? '')}` as Href,
  newFolder: '/conversations/new-folder' as Href,
  folder: (id: string) => `/conversations/folder/${id}` as Href,
  /** Nouvelle conversation rangée dans un dossier. */
  newChatInFolder: (folderId: string) => `/chat?folderId=${encodeURIComponent(folderId)}` as Href,
  // L'onglet « Profil » ouvre « Mon Profil » ; les paramètres sont une page à part.
  profile: '/profile' as Href,
  /** Mon Profil ouvert depuis Paramètres : le retour revient à Paramètres. */
  profileFromSettings: '/profile?from=settings' as Href,
  settings: '/profile/settings' as Href,
  /** Paramètres ouverts depuis Mon Profil : le retour revient à Mon Profil. */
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
  settings: routes.settings,
  help: routes.help,
};
