import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '../../navigation/routes';
import { SavedAnswersView } from './SavedAnswersView';
import { useSavedAnswers } from './use-saved-answers';

export function SavedAnswersScreen() {
  const router = useRouter();
  const saved = useSavedAnswers();
  return (
    <SavedAnswersView
      answers={saved.answers}
      loading={saved.loading}
      onOpen={(a) => router.push(routes.chatConversation(a.conversationId))}
      onRemove={(a) => void saved.remove(a.messageId)}
      onBack={() => (router.canGoBack() ? router.back() : router.navigate(routes.chat))}
    />
  );
}
