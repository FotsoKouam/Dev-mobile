import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/ui/Buttons';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useT } from '../../i18n';
import { radius } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import type { PhotoMarker } from '../../types/assistance';
import { AnnotatedPhoto } from './AnnotatedPhoto';

export interface TakenPhoto {
  uri: string;
  aspectRatio: number;
}

interface Props {
  photo: TakenPhoto;
  onSave: (photo: TakenPhoto & { markers: PhotoMarker[]; note: string }) => void;
  onCancel: () => void;
}

const MAX_MARKERS = 9;

export function PhotoAnnotator({ photo, onSave, onCancel }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const [markers, setMarkers] = useState<PhotoMarker[]>([]);
  const [note, setNote] = useState('');
  return (
    <Modal visible animationType="slide" onRequestClose={onCancel}>
      <SafeAreaView style={styles.safe}>
        <ScreenHeader title={t.assist.annotateTitle} onBack={onCancel} />
        <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.hint}>{t.assist.annotateHint}</Text>
            <AnnotatedPhoto
              uri={photo.uri}
              aspectRatio={photo.aspectRatio}
              markers={markers}
              label={t.assist.annotatePhoto}
              onAddMarker={(m) => setMarkers((list) => (list.length < MAX_MARKERS ? [...list, m] : list))}
              testID="annotate-photo"
            />
            {markers.length > 0 ? (
              <Button
                label={t.assist.annotateUndo}
                icon="arrow-undo-outline"
                variant="secondary"
                onPress={() => setMarkers((list) => list.slice(0, -1))}
                testID="annotate-undo"
              />
            ) : null}
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={t.assist.annotateNote}
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={t.assist.annotateNote}
              multiline
              maxLength={300}
              style={styles.input}
              testID="annotate-note"
            />
            <Button label={t.assist.annotateSave} icon="checkmark" onPress={() => onSave({ ...photo, markers, note })} testID="annotate-save" />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: 14, gap: 12, paddingBottom: 32 },
  hint: { fontSize: 13, color: c.textMuted },
  input: {
    minHeight: 70,
    padding: 12,
    textAlignVertical: 'top',
    fontSize: 14,
    color: c.text,
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
  },
}));
