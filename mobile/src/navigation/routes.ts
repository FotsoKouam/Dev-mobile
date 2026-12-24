import type { Href } from 'expo-router';
import type { DrawerDestination } from '../components/ui/AppDrawer';

// Chemins centralisés (le groupe (app) n'apparaît pas dans l'URL).
export const routes = {
  login: '/login' as Href,
  loading: '/loading' as Href,
  chat: '/chat' as Href,
  chatConversation: (id: string) => `/chat/${id}` as Href,
  conversations: '/conversations' as Href,
  newFolder: '/conversations/new-folder' as Href,
  documents: '/documents' as Href,
  profile: '/profile' as Href,
  settings: '/profile/settings' as Href,
  notifications: '/profile/notifications' as Href,
  help: '/profile/help' as Href,
};

export const drawerRoutes: Record<DrawerDestination, Href> = {
  profile: routes.profile,
  conversations: routes.conversations,
  documents: routes.documents,
  settings: routes.settings,
  help: routes.help,
};
