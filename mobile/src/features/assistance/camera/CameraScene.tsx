import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons, type IconName } from '../../../components/ui/icon';
import { useT } from '../../../i18n';
import { fonts, radius } from '../../../theme/campus';
import { makeStyles, useTheme } from '../../../theme/theme';
import type { AssistanceSheet, InterventionDetail } from '../../../types/assistance';
import type { Notice } from '../ArContent';
import type { PanelPlaces } from './use-object-tracking';
import { BouncingArrow, Confetti, Pop, Ripple, WorldButton, WorldPanel, WorldTool } from './world';

const PANEL_WIDTH = 270;
const ABOVE_HEIGHT = 240;
const BELOW_HEIGHT = 260;
const FRAME = 134;
const SIDE_WIDTH = 64;
const SIDE_HEIGHT = 210;
const TRAIL_COUNT = 5;

interface Props {
  places: PanelPlaces;
  sheet: AssistanceSheet | null;
  intervention: InterventionDetail | null;
  stepIndex: number;
  warningRead: boolean;
  notice: Notice | null;
  onWarningRead: () => void;
  onStepChange: (index: number) => void;
  onProof: () => void;
  onPhoto: () => void;
  onConfirm: () => void;
  onSeeIntervention: () => void;
  onScanAnother: () => void;
}

export function CameraScene(p: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const { sheet, intervention, stepIndex, places, notice } = p;
  const step = sheet?.steps[stepIndex];
  const ready = !!sheet && !!intervention && !!step;
  const finished = ready && !!intervention.finishedAt && !notice;
  const working = ready && !intervention.finishedAt;
  return (
    <View style={styles.layer} pointerEvents="box-none" testID="camera-scene">
      <WorldPanel place={places.frame} width={FRAME} height={FRAME}>
        <View style={[styles.corner, styles.topLeft]} />
        <View style={[styles.corner, styles.topRight]} />
        <View style={[styles.corner, styles.bottomLeft]} />
        <View style={[styles.corner, styles.bottomRight]} />
        {finished ? <Confetti /> : null}
      </WorldPanel>

      {working ? <Trail {...p} sheet={sheet} intervention={intervention} /> : null}

      {working ? (
        <WorldPanel place={places.tools} width={SIDE_WIDTH} height={SIDE_HEIGHT} style={styles.side}>
          {step.proof ? <WorldTool icon="document-text" text={t.assist.proofShort} label={t.assist.proof} onPress={p.onProof} testID="step-proof" /> : null}
          <PhotoTool count={intervention.photos.filter((x) => x.stepIndex === stepIndex).length} onPress={p.onPhoto} />
        </WorldPanel>
      ) : null}

      <WorldPanel place={places.above} width={PANEL_WIDTH} height={ABOVE_HEIGHT} style={styles.toBottom}>
        {notice ? (
          <Pop key={`notice-${notice.text}`}>
            <Message icon={notice.kind === 'success' ? 'checkmark-circle' : 'information-circle'} title={notice.text} success={notice.kind === 'success'} />
          </Pop>
        ) : finished ? (
          <Pop key="done">
            <Message icon="trophy" title={t.assist.doneTitle} body={t.assist.doneBody(sheet.steps.length)} success />
          </Pop>
        ) : working ? (
          <Pop key={`step-${stepIndex}`}>
            <View style={styles.card}>
              <Text style={styles.count}>{t.assist.stepOf(stepIndex + 1, sheet.steps.length)}</Text>
              <Text style={styles.title} numberOfLines={2}>
                {step.title}
              </Text>
              <Text style={styles.instruction} numberOfLines={5}>
                {step.instruction}
              </Text>
            </View>
          </Pop>
        ) : (
          <View style={[styles.card, styles.center]}>
            <ActivityIndicator color={colors.accent} />
            <Text style={styles.instruction}>{t.assist.loading}</Text>
          </View>
        )}
        <BouncingArrow color={notice?.kind === 'success' || finished ? '#4ADE80' : colors.accent} />
      </WorldPanel>

      {ready && notice?.kind !== 'success' ? (
        <WorldPanel place={places.below} width={PANEL_WIDTH} height={BELOW_HEIGHT} style={styles.stack}>
          {finished ? (
            <Pop key="done-actions">
              <View style={styles.stack}>
                <WorldButton label={t.assist.seeHistory} icon="list" pulse onPress={p.onSeeIntervention} testID="see-intervention" />
                <WorldButton label={t.assist.scanAnother} icon="scan" tone="light" onPress={p.onScanAnother} testID="scan-another" />
              </View>
            </Pop>
          ) : (
            <StepActions {...p} sheet={sheet} intervention={intervention} />
          )}
        </WorldPanel>
      ) : null}
    </View>
  );
}

type ReadyProps = Props & { sheet: AssistanceSheet; intervention: InterventionDetail };

function StepActions({ sheet, intervention, stepIndex, warningRead, onWarningRead, onConfirm, onStepChange }: ReadyProps) {
  const styles = useStyles();
  const t = useT();
  const { warning } = sheet.steps[stepIndex];
  const confirmed = !!intervention.confirmedSteps[stepIndex];
  const mustRead = !!warning && !warningRead && !confirmed;
  const nextOpen = sheet.steps.findIndex((_, i) => !intervention.confirmedSteps[i]);
  return (
    <Pop key={`actions-${stepIndex}`}>
      <View style={styles.stack}>
        {warning ? (
          <View style={[styles.alert, !mustRead && styles.alertRead]} accessibilityRole="alert">
            <Ionicons name="warning" size={26} color="#FFFFFF" />
            <View style={styles.flex}>
              <Text style={styles.alertTitle}>{t.assist.warning}</Text>
              <Text style={styles.alertText} numberOfLines={4}>
                {warning}
              </Text>
            </View>
          </View>
        ) : null}
        {mustRead ? (
          <WorldButton label={t.assist.warningRead} icon="eye" tone="light" pulse onPress={onWarningRead} testID="warning-read" />
        ) : confirmed ? (
          <WorldButton label={t.assist.continueTo(nextOpen + 1)} icon="arrow-forward" tone="success" onPress={() => onStepChange(nextOpen)} testID="step-continue" />
        ) : (
          <WorldButton label={t.assist.confirm} icon="checkmark" pulse onPress={onConfirm} testID="step-confirm" />
        )}
      </View>
    </Pop>
  );
}

function Trail({ places, sheet, intervention, stepIndex, onStepChange }: ReadyProps) {
  const styles = useStyles();
  const t = useT();
  const total = sheet.steps.length;
  const first = Math.max(0, Math.min(stepIndex - 2, total - TRAIL_COUNT));
  return (
    <WorldPanel place={places.trail} width={SIDE_WIDTH} height={SIDE_HEIGHT} style={styles.trail}>
      {sheet.steps.slice(first, first + TRAIL_COUNT).map((s, i) => {
        const index = first + i;
        const done = !!intervention.confirmedSteps[index];
        const current = index === stepIndex;
        return (
          <Pressable
            key={`${index}-${s.title}`}
            onPress={() => onStepChange(index)}
            hitSlop={{ top: 3, bottom: 3, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={`${t.assist.stepOf(index + 1, total)}, ${s.title}${done ? `, ${t.assist.confirmed}` : ''}`}
            accessibilityState={{ selected: current }}
            style={[styles.dot, done && styles.dotDone, current && styles.dotCurrent]}
            testID={`step-dot-${index}`}
          >
            {done ? <Ionicons name="checkmark" size={18} color="#FFFFFF" /> : <Text style={styles.dotText}>{index + 1}</Text>}
          </Pressable>
        );
      })}
    </WorldPanel>
  );
}

function PhotoTool({ count, onPress }: { count: number; onPress: () => void }) {
  const t = useT();
  return <WorldTool icon="camera" text={count > 0 ? t.assist.photoCount(count) : t.assist.photo} label={t.assist.takePhoto} onPress={onPress} testID="step-photo" />;
}

function Message({ icon, title, body, success }: { icon: IconName; title: string; body?: string; success: boolean }) {
  const styles = useStyles();
  return (
    <View style={[styles.card, styles.center, success && styles.cardSuccess]} accessible accessibilityRole="alert" accessibilityLiveRegion="polite">
      <View>
        {success ? <Ripple color="#4ADE80" /> : null}
        <Ionicons name={icon} size={46} color={success ? '#4ADE80' : '#FFFFFF'} />
      </View>
      <Text style={[styles.title, styles.centerText]}>{title}</Text>
      {body ? <Text style={[styles.instruction, styles.centerText]}>{body}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  layer: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  flex: { flex: 1 },
  toBottom: { justifyContent: 'flex-end' },
  stack: { gap: 10 },
  center: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
  corner: { position: 'absolute', width: 34, height: 34, borderColor: c.accent },
  topLeft: { top: 0, left: 0, borderTopWidth: 5, borderLeftWidth: 5, borderTopLeftRadius: 12 },
  topRight: { top: 0, right: 0, borderTopWidth: 5, borderRightWidth: 5, borderTopRightRadius: 12 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 5, borderLeftWidth: 5, borderBottomLeftRadius: 12 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 5, borderRightWidth: 5, borderBottomRightRadius: 12 },
  side: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  trail: { alignItems: 'center', justifyContent: 'center', gap: 6 },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(0,31,63,0.85)',
  },
  dotDone: { backgroundColor: '#15803D' },
  dotCurrent: { width: 40, height: 40, borderRadius: 20, borderColor: c.accent, borderWidth: 3 },
  dotText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  card: {
    gap: 4,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: c.accent,
    backgroundColor: 'rgba(0,31,63,0.9)',
  },
  cardSuccess: { borderColor: '#4ADE80', backgroundColor: 'rgba(9,58,32,0.94)' },
  count: { color: c.accent, fontSize: 13, fontWeight: '700' },
  title: { fontFamily: fonts.serif, color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  instruction: { color: '#E5ECF5', fontSize: 15, lineHeight: 21 },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(185,54,54,0.95)',
  },
  alertRead: { backgroundColor: 'rgba(120,45,45,0.85)', borderColor: 'rgba(255,255,255,0.5)' },
  alertTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  alertText: { color: '#FFFFFF', fontSize: 14, lineHeight: 19 },
}));
