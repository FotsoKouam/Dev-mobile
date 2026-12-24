import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { AppDrawer, type DrawerDestination } from '../../components/ui/AppDrawer';
import { useProfile } from '../../hooks/use-profile';
import { useT } from '../../i18n';
import { drawerRoutes, routes } from '../../navigation/routes';
import { ChatView } from './ChatView';
import { useChat } from './use-chat';

/** Écran chat : branché sur l'API via useChat (une conversation existante ou nouvelle). */
export function ChatScreen({ conversationId }: { conversationId?: string }) {
  const t = useT();
  const router = useRouter();
  const profile = useProfile();
  const chat = useChat(conversationId);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navigate = (destination: DrawerDestination) => {
    setDrawerOpen(false);
    router.navigate(drawerRoutes[destination]);
  };

  return (
    <>
      <ChatView
        title={chat.title ?? t.chatNewConversationTitle}
        online={chat.online}
        userName={profile.name}
        messages={chat.messages}
        loading={chat.loading}
        sending={chat.sending}
        errorMessage={chat.errorMessage}
        onSend={chat.send}
        onRetry={chat.retry}
        onMenuPress={() => setDrawerOpen(true)}
        onAvatarPress={() => router.navigate(routes.settings)}
      />
      <AppDrawer
        visible={drawerOpen}
        userName={profile.name}
        userRole={profile.role}
        online={chat.online}
        onClose={() => setDrawerOpen(false)}
        onNavigate={navigate}
      />
    </>
  );
}
