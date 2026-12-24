import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ChatScreen } from '../../../features/chat/ChatScreen';

export default function ConversationRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // key : remonte l'écran à chaque changement de conversation
  return <ChatScreen key={id} conversationId={id} />;
}
