import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { FolderScreen } from '../../../../features/conversations/FolderScreen';

export default function FolderRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // key : remonte l'écran à chaque changement de dossier
  return <FolderScreen key={id} folderId={id} />;
}
