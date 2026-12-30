import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Button } from '../../components/ui/Buttons';
import { Ionicons } from '../../components/ui/icon';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useIsOnline } from '../../hooks/use-network-status';
import { useSessionExpired } from '../../hooks/use-session-expired';
import { useT } from '../../i18n';
import { isUnauthorized, messageForError } from '../../services/error-messages';
import { FOLDER_COLORS, radius, TOUCH_MIN, type FolderColorKey } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import { createFolderAndCache } from './folder-actions';

const COLOR_KEYS = Object.keys(FOLDER_COLORS) as FolderColorKey[];

/** Créer un dossier : POST /api/folders (réseau requis), puis retour à la liste. */
export function CreateFolderScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const router = useRouter();
  const online = useIsOnline();
  const onSessionExpired = useSessionExpired();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<FolderColorKey>('navy');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const colorValue = FOLDER_COLORS[color].hex;

  const submit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t.folderNameRequired);
      return;
    }
    if (!online) {
      setError(t.folderCreateOffline);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createFolderAndCache({ name: trimmed, description: description.trim() || undefined, color: colorValue });
      router.back();
    } catch (e) {
      if (isUnauthorized(e)) {
        await onSessionExpired();
        return;
      }
      setError(messageForError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.createFolder} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.preview}>
          <View style={[styles.previewIcon, { backgroundColor: colorValue }]}>
            <Ionicons name="folder-outline" size={20} color={FOLDER_COLORS[color].onColor} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.previewName} numberOfLines={1}>
              {name.trim() || t.folderPreviewName}
            </Text>
            {description.trim() ? (
              <Text style={styles.previewDesc} numberOfLines={1}>
                {description.trim()}
              </Text>
            ) : null}
          </View>
        </View>

        <Text style={styles.label}>{t.folderNameLabel}</Text>
        <TextInput
          value={name}
          onChangeText={(t) => {
            setName(t);
            if (error) setError(null);
          }}
          placeholder={t.folderNamePlaceholder}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={t.folderNameLabel}
          maxLength={80}
          style={styles.input}
          testID="folder-name"
        />
        {error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}

        <Text style={styles.label}>{t.folderDescriptionLabel}</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder={t.folderDescriptionPlaceholder}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={t.folderDescriptionLabel}
          maxLength={200}
          multiline
          style={[styles.input, styles.textarea]}
        />

        <Text style={styles.label}>{t.folderColorLabel}</Text>
        <View style={styles.colors} accessibilityRole="radiogroup">
          {COLOR_KEYS.map((key) => {
            const selected = key === color;
            return (
              <Pressable
                key={key}
                onPress={() => setColor(key)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={t.folderColorA11y(t.folderColorNames[key])}
                style={styles.colorHit}
              >
                <View
                  style={[styles.swatch, { backgroundColor: FOLDER_COLORS[key].hex }, selected && styles.swatchSelected]}
                />
              </Pressable>
            );
          })}
        </View>

        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button label={t.cancel} variant="secondary" onPress={() => router.back()} />
          </View>
          <View style={styles.flex}>
            <Button label={t.create} onPress={() => void submit()} disabled={saving} testID="folder-create" />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.cream },
  content: { padding: 14, gap: 8, paddingBottom: 32 },
  flex: { flex: 1 },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    marginBottom: 8,
  },
  previewIcon: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  previewName: { fontSize: 14, fontWeight: '700', color: c.text },
  previewDesc: { fontSize: 12, color: c.textMuted },
  label: { fontSize: 12, fontWeight: '700', color: c.text, marginTop: 6 },
  input: {
    minHeight: TOUCH_MIN,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: c.text,
    backgroundColor: c.surface,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: c.border,
  },
  textarea: { minHeight: 80, textAlignVertical: 'top' },
  error: { fontSize: 12, color: c.dangerText },
  colors: { flexDirection: 'row', gap: 4 },
  colorHit: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: c.border },
  swatchSelected: { borderWidth: 3, borderColor: c.text },
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
}));
