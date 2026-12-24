import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ChatScreen } from '../../../features/chat/ChatScreen';

export default function NewChatRoute() {
  // folderId : nouvelle conversation lancée depuis un dossier (bouton « + »).
  const { folderId } = useLocalSearchParams<{ folderId?: string }>();
  // key : un autre dossier repart d'une conversation vierge
  return <ChatScreen key={folderId ?? 'none'} folderId={folderId || undefined} />;
}
