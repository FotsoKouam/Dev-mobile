import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/ui/Buttons';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Ionicons } from '../../components/ui/icon';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useT } from '../../i18n';
import { currentDb } from '../../offline/db';
import { deleteInterventionPhoto } from '../../offline/intervention-photos';
import { deleteIntervention, getIntervention } from '../../offline/interventions';
import { makeStyles, useTheme } from '../../theme/theme';
import type { InterventionDetail } from '../../types/assistance';
import { formatShortDate, formatTime } from '../../utils/format';
import { AnnotatedPhoto } from './AnnotatedPhoto';

export function InterventionScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [item, setItem] = useState<InterventionDetail | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const ctx = await currentDb();
      const found = ctx && id ? await getIntervention(ctx.db, id) : null;
      if (active) setItem(found);
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const remove = async () => {
    setConfirmDelete(false);
    const ctx = await currentDb();
    if (ctx && id) for (const uri of await deleteIntervention(ctx.db, id)) deleteInterventionPhoto(uri);
    router.back();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title={item?.sheetName ?? t.assist.history} onBack={() => router.back()} />
      {item ? (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.meta}>
            {[
              `${formatShortDate(item.startedAt)} · ${formatTime(item.startedAt)}`,
              item.finishedAt ? t.assist.historyDone : t.assist.historyInProgress,
              item.sheetCode,
            ].join(' · ')}
          </Text>
          {item.stepTitles.map((title, i) => {
            const at = item.confirmedSteps[i];
            return (
              <Card key={`${i}-${title}`}>
                <View style={styles.step}>
                  <View style={styles.head}>
                    <Ionicons name={at ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={at ? colors.online : colors.textMuted} />
                    <View style={styles.texts}>
                      <Text style={styles.title}>{`${i + 1}. ${title}`}</Text>
                      <Text style={styles.meta}>
                        {at ? t.assist.historyConfirmedAt(`${formatShortDate(at)} · ${formatTime(at)}`) : t.assist.historyNotConfirmed}
                      </Text>
                    </View>
                  </View>
                  {item.photos
                    .filter((p) => p.stepIndex === i)
                    .map((p) => (
                      <View key={p.id} style={styles.photo}>
                        <AnnotatedPhoto uri={p.uri} aspectRatio={p.aspectRatio} markers={p.markers} label={t.assist.photoLabel(i + 1)} testID={`photo-${p.id}`} />
                        {p.note ? <Text style={styles.note}>{p.note}</Text> : null}
                      </View>
                    ))}
                </View>
              </Card>
            );
          })}
          <Button label={t.assist.remove} icon="trash-outline" variant="secondary" onPress={() => setConfirmDelete(true)} testID="delete-intervention" />
        </ScrollView>
      ) : null}
      <ConfirmDialog
        visible={confirmDelete}
        title={t.assist.removeTitle}
        message={t.assist.removeBody}
        confirmLabel={t.deleteAction}
        destructive
        onConfirm={() => void remove()}
        onCancel={() => setConfirmDelete(false)}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: 14, gap: 10, paddingBottom: 32 },
  step: { padding: 12, gap: 10 },
  head: { flexDirection: 'row', gap: 10 },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 14, fontWeight: '700', color: c.text },
  meta: { fontSize: 12, color: c.textMuted },
  photo: { gap: 6 },
  note: { fontSize: 13, lineHeight: 19, color: c.textBody },
}));
