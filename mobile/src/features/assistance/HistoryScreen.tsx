import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState } from '../../components/ui/EmptyState';
import { Ionicons } from '../../components/ui/icon';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useT } from '../../i18n';
import { routes } from '../../navigation/routes';
import { currentDb } from '../../offline/db';
import { listInterventions } from '../../offline/interventions';
import { radius } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import type { InterventionSummary } from '../../types/assistance';
import { formatShortDate, formatTime } from '../../utils/format';

export function HistoryScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const router = useRouter();
  const [items, setItems] = useState<InterventionSummary[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void (async () => {
        const ctx = await currentDb();
        const list = ctx ? await listInterventions(ctx.db) : [];
        if (active) setItems(list);
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title={t.assist.history} onBack={() => router.back()} />
      <FlatList
        data={items ?? []}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.content}
        renderItem={({ item }) => {
          const status = item.finishedAt ? t.assist.historyDone : t.assist.historyInProgress;
          const progress = t.assist.historyProgress(item.confirmedCount, item.stepTitles.length);
          const date = `${formatShortDate(item.startedAt)} · ${formatTime(item.startedAt)}`;
          return (
            <Pressable
              onPress={() => router.push(routes.intervention(item.id))}
              accessibilityRole="button"
              accessibilityLabel={[item.sheetName, status, progress, date].join(', ')}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              testID={`intervention-${item.id}`}
            >
              <Ionicons name={item.finishedAt ? 'checkmark-circle' : 'time-outline'} size={24} color={item.finishedAt ? colors.online : colors.accent} />
              <View style={styles.texts}>
                <Text style={styles.name} numberOfLines={1}>
                  {item.sheetName}
                </Text>
                <Text style={styles.meta}>{date}</Text>
                <Text style={styles.meta}>
                  {[status, progress, item.photoCount > 0 ? t.assist.photoCount(item.photoCount) : ''].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          );
        }}
        ListEmptyComponent={items ? <EmptyState icon="scan-outline" title={t.assist.title} body={t.assist.historyEmpty} /> : undefined}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: 14, gap: 8, flexGrow: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
  },
  pressed: { backgroundColor: c.background },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 14, fontWeight: '700', color: c.text },
  meta: { fontSize: 12, color: c.textMuted },
}));
