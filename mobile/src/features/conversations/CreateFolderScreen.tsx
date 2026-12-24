import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Button } from '../../components/ui/Buttons';
import { Ionicons } from '../../components/ui/icon';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useT, type Strings } from '../../i18n';
import { addFolder } from '../../mocks/folders-store';
import { palette, radius, TOUCH_MIN } from '../../theme/campus';

type ColorKey = keyof Strings['folderColorNames'];

const COLORS: { key: ColorKey; hex: string }[] = [
  { key: 'navy', hex: palette.navy },
  { key: 'orange', hex: palette.accent },
  { key: 'green', hex: palette.folderGreen },
  { key: 'red', hex: palette.folderRed },
  { key: 'light', hex: palette.folderLight },
];

/** Créer un dossier — enregistré dans le magasin simulé (pas d'API dossiers côté backend). */
export function CreateFolderScreen() {
  const t = useT();
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<ColorKey>('navy');
  const [error, setError] = useState<string | null>(null);
  const colorValue = COLORS.find((c) => c.key === color)?.hex ?? palette.navy;

  const submit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t.folderNameRequired);
      return;
    }
    addFolder({ name: trimmed, description: description.trim() || undefined, color: colorValue });
    router.back();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.createFolder} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.preview}>
          <View style={[styles.previewIcon, { backgroundColor: colorValue }]}>
            <Ionicons name="folder-outline" size={20} color={color === 'light' ? palette.navy : palette.onNavy} />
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
          placeholderTextColor={palette.textMuted}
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
          placeholderTextColor={palette.textMuted}
          accessibilityLabel={t.folderDescriptionLabel}
          maxLength={200}
          multiline
          style={[styles.input, styles.textarea]}
        />

        <Text style={styles.label}>{t.folderColorLabel}</Text>
        <View style={styles.colors} accessibilityRole="radiogroup">
          {COLORS.map((c) => {
            const selected = c.key === color;
            return (
              <Pressable
                key={c.key}
                onPress={() => setColor(c.key)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={t.folderColorA11y(t.folderColorNames[c.key])}
                style={styles.colorHit}
              >
                <View style={[styles.swatch, { backgroundColor: c.hex }, selected && styles.swatchSelected]} />
              </Pressable>
            );
          })}
        </View>

        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button label={t.cancel} variant="secondary" onPress={() => router.back()} />
          </View>
          <View style={styles.flex}>
            <Button label={t.create} onPress={submit} testID="folder-create" />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.cream },
  content: { padding: 14, gap: 8, paddingBottom: 32 },
  flex: { flex: 1 },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.border,
    marginBottom: 8,
  },
  previewIcon: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  previewName: { fontSize: 14, fontWeight: '700', color: palette.text },
  previewDesc: { fontSize: 12, color: palette.textMuted },
  label: { fontSize: 12, fontWeight: '700', color: palette.text, marginTop: 6 },
  input: {
    minHeight: TOUCH_MIN,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: palette.text,
    backgroundColor: palette.surface,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: palette.border,
  },
  textarea: { minHeight: 80, textAlignVertical: 'top' },
  error: { fontSize: 12, color: palette.danger },
  colors: { flexDirection: 'row', gap: 4 },
  colorHit: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: palette.border },
  swatchSelected: { borderWidth: 3, borderColor: palette.text },
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
});
