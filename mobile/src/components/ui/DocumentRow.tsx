import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import type { CachedDocument } from '../../types/documents';
import { formatShortDate } from '../../utils/format';
import { formatSize } from '../../utils/format-size';
import { Ionicons } from './icon';

interface Props {
  document: CachedDocument;
  /** Progression (0 à 1) du téléchargement en cours, absente sinon. */
  progress?: number;
  /** Consulte le document (téléchargé : ouvert ; sinon : invite à le télécharger). */
  onOpen: (doc: CachedDocument) => void;
}

/** Ligne d'un document : nom, date, taille, état ; toucher la ligne (ou la flèche) consulte le document. */
function DocumentRowBase({ document: doc, progress, onOpen }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const downloading = progress !== undefined;
  const size = formatSize(doc.sizeBytes, { bytes: t.sizeBytes, kilobytes: t.sizeKilobytes, megabytes: t.sizeMegabytes });
  const state = downloading
    ? t.documentsDownloading
    : doc.outdated
      ? t.documentsOutdated
      : doc.downloaded
        ? t.documentsDownloaded
        : '';

  return (
    <View style={styles.row}>
      <Pressable
        style={styles.open}
        onPress={() => onOpen(doc)}
        accessibilityRole="button"
        accessibilityLabel={`${t.documentOpenLabel(doc.name)}, ${t.documentRowLabel(doc.name, state, size)}`}
        testID={`document-open-${doc.id}`}
      >
      <View style={styles.icon}>
        <Ionicons name="document-text-outline" size={20} color={colors.danger} />
      </View>
      <View style={styles.texts}>
        <Text style={styles.title} numberOfLines={2}>
          {doc.name}
        </Text>
        <Text style={styles.meta}>{[formatShortDate(doc.updatedAt), size].filter(Boolean).join(' · ')}</Text>
        {state ? (
          <Text style={[styles.state, doc.outdated && styles.stateWarning]}>
            {downloading ? `${state} ${Math.round((progress ?? 0) * 100)} %` : state}
          </Text>
        ) : null}
      </View>
        {downloading ? null : <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
      </Pressable>
      {downloading ? (
        <View style={styles.action} accessibilityRole="progressbar" accessibilityLabel={t.documentsDownloading}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : null}
    </View>
  );
}

/** Mémorisée : une ligne n'est redessinée que si son document ou sa progression change. */
export const DocumentRow = React.memo(DocumentRowBase);

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 64,
    paddingLeft: 12,
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: c.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 12 },
  texts: { flex: 1, paddingVertical: 10 },
  title: { fontSize: 14, fontWeight: '700', color: c.text },
  meta: { fontSize: 12, color: c.textMuted, marginTop: 2 },
  state: { fontSize: 12, fontWeight: '600', color: c.accentText, marginTop: 2 },
  stateWarning: { color: c.warningText },
  action: { width: TOUCH_MIN, minHeight: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: c.background },
}));
