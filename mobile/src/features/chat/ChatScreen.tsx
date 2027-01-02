import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { AppDrawer, type DrawerDestination } from '../../components/ui/AppDrawer';
import { useProfile } from '../../hooks/use-profile';
import { useT } from '../../i18n';
import { drawerRoutes, routes } from '../../navigation/routes';
import { OptionsSheet } from '../../components/ui/OptionsSheet';
import { useFolders } from '../conversations/use-folders';
import { useMoveConversation } from '../conversations/use-move-conversation';
import { ChatView } from './ChatView';
import { useConversationFolder } from './use-conversation-folder';
import { useAnswerActions } from './use-answer-actions';
import { useChat } from './use-chat';

export function ChatScreen({ conversationId, folderId }: { conversationId?: string; folderId?: string }) {
  const t = useT();
  const router = useRouter();
  const profile = useProfile();
  const chat = useChat(conversationId, folderId);
  const answers = useAnswerActions();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [folderSheetOpen, setFolderSheetOpen] = useState(false);
  const [placedIn, setPlacedIn] = useState<string | null>(null);
  const { folders } = useFolders();
  const { move, error: moveError } = useMoveConversation();
  const currentFolder = useConversationFolder(chat.conversationId);
  const canShortcut = !!chat.conversationId && !folderId && !currentFolder && !placedIn && chat.messages.length > 0;

  const chooseFolder = (key: string) => {
    setFolderSheetOpen(false);
    const folder = folders.find((f) => f.id === key);
    if (!chat.conversationId || !folder) return;
    void move(chat.conversationId, folder.id).then((ok) => {
      if (ok) setPlacedIn(folder.name);
    });
  };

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
        savedIds={answers.savedIds}
        reportedIds={answers.reportedIds}
        copiedId={answers.copiedId}
        onToggleSave={(id) => void answers.toggleSave(id)}
        onReport={(id, reason) => void answers.report(id, reason)}
        onCancelReport={(id) => void answers.unreport(id)}
        onCopy={(message) => void answers.copyAnswer(message)}
        onShare={(message) => void answers.shareAnswer(message)}
        onOpenReference={(ref) =>
          router.push(
            routes.reference({
              name: ref.documentName,
              location: ref.location,
              page: ref.page,
              excerpt: ref.excerpt,
              documentId: ref.documentId,
            }),
          )
        }
        onAddToFolder={
          canShortcut
            ? () => (folders.length > 0 ? setFolderSheetOpen(true) : router.push(routes.newFolder))
            : undefined
        }
        statusNotice={moveError ?? (placedIn ? t.addedToFolder(placedIn) : null)}
        onMenuPress={() => setDrawerOpen(true)}
        onAvatarPress={() => router.navigate(routes.profile)}
      />
      <OptionsSheet
        visible={folderSheetOpen}
        title={t.addToFolderTitle}
        options={folders.map((f) => ({ key: f.id, label: f.name, swatch: f.color }))}
        onSelect={chooseFolder}
        onClose={() => setFolderSheetOpen(false)}
        testID="chat-folder-sheet"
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
