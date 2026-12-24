import React from 'react';
import { OptionsSheet } from '../../components/ui/OptionsSheet';
import { useT } from '../../i18n';
import type { ConversationSummary, Folder } from '../../types/chat';

export const NO_FOLDER_KEY = '__none__';

interface Props {
  /** Conversation dont le menu est ouvert (null : feuille fermée). */
  conversation: ConversationSummary | null;
  folders: Folder[];
  onMove: (conversationId: string, folderId: string | null) => void;
  onClose: () => void;
}

/** Menu d'une conversation : la déplacer vers un dossier ou « Sans dossier ». */
export function MoveConversationSheet({ conversation, folders, onMove, onClose }: Props) {
  const t = useT();
  const current = conversation?.folderId ?? null;
  return (
    <OptionsSheet
      visible={!!conversation}
      title={t.moveToFolderTitle}
      options={[
        { key: NO_FOLDER_KEY, label: t.noFolder, icon: 'remove-circle-outline', selected: current === null },
        ...folders.map((f) => ({ key: f.id, label: f.name, swatch: f.color, selected: f.id === current })),
      ]}
      onSelect={(key) => {
        if (!conversation) return;
        const target = key === NO_FOLDER_KEY ? null : key;
        onClose();
        if (target !== current) onMove(conversation.id, target);
      }}
      onClose={onClose}
      testID="move-sheet"
    />
  );
}
