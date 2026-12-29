import React, { useState } from 'react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { OptionsSheet } from '../../components/ui/OptionsSheet';
import { useT } from '../../i18n';
import type { ConversationSummary, Folder } from '../../types/chat';

export const NO_FOLDER_KEY = '__none__';
export const DELETE_KEY = '__delete__';

interface Props {
  /** Conversation dont le menu est ouvert (null : feuille fermée). */
  conversation: ConversationSummary | null;
  folders: Folder[];
  onMove: (conversationId: string, folderId: string | null) => void;
  /** Suppression (après confirmation) ; absente : l'option n'est pas proposée. */
  onDelete?: (conversationId: string) => void;
  onClose: () => void;
}

/** Menu d'une conversation : la déplacer vers un dossier ou « Sans dossier ». */
export function MoveConversationSheet({ conversation, folders, onMove, onDelete, onClose }: Props) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const current = conversation?.folderId ?? null;
  return (
    <>
      <OptionsSheet
        visible={!!conversation && !confirming}
        title={t.moveToFolderTitle}
        options={[
          { key: NO_FOLDER_KEY, label: t.noFolder, icon: 'remove-circle-outline', selected: current === null },
          ...folders.map((f) => ({ key: f.id, label: f.name, swatch: f.color, selected: f.id === current })),
          ...(onDelete ? [{ key: DELETE_KEY, label: t.deleteConversation, icon: 'trash-outline' as const }] : []),
        ]}
        onSelect={(key) => {
          if (!conversation) return;
          if (key === DELETE_KEY) {
            setConfirming(true);
            return;
          }
          const target = key === NO_FOLDER_KEY ? null : key;
          onClose();
          if (target !== current) onMove(conversation.id, target);
        }}
        onClose={onClose}
        testID="move-sheet"
      />
      <ConfirmDialog
        visible={!!conversation && confirming}
        title={t.deleteConversationTitle}
        message={t.deleteConversationBody}
        confirmLabel={t.deleteAction}
        destructive
        onConfirm={() => {
          const id = conversation?.id;
          setConfirming(false);
          onClose();
          if (id && onDelete) onDelete(id);
        }}
        onCancel={() => {
          setConfirming(false);
          onClose();
        }}
        testID="delete-conversation-dialog"
      />
    </>
  );
}
