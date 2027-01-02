import React, { useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Button } from '../../components/ui/Buttons';
import { Ionicons } from '../../components/ui/icon';
import { useT } from '../../i18n';
import { fonts, radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import type { AssistanceSheet } from '../../types/assistance';

interface Props {
  sheet: AssistanceSheet;
  stepIndex: number;
  confirmed: boolean;
  photoCount: number;
  canTakePhoto: boolean;
  onStepChange: (index: number) => void;
  onProof: () => void;
  onPhoto: () => void;
  onConfirm: () => void;
}

export function StepCard(props: Props) {
  return <StepCardContent key={`${props.sheet.code}-${props.stepIndex}`} {...props} />;
}

function StepCardContent({ sheet, stepIndex, confirmed, photoCount, canTakePhoto, onStepChange, onProof, onPhoto, onConfirm }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const { height } = useWindowDimensions();
  const [warningRead, setWarningRead] = useState(false);
  const step = sheet.steps[stepIndex];
  const total = sheet.steps.length;
  const { proof, warning } = step;
  const blocked = !!warning && !warningRead && !confirmed;
  return (
    <View testID="step-card">
      <View style={styles.head}>
        <NavButton icon="chevron-back" label={t.assist.previous} disabled={stepIndex === 0} onPress={() => onStepChange(stepIndex - 1)} />
        <View style={styles.headTexts}>
          <Text style={styles.count}>{t.assist.stepOf(stepIndex + 1, total)}</Text>
          <View style={styles.progress}>
            <View style={[styles.progressDone, { width: `${((stepIndex + 1) / total) * 100}%` }]} />
          </View>
        </View>
        <NavButton icon="chevron-forward" label={t.assist.next} disabled={stepIndex === total - 1} onPress={() => onStepChange(stepIndex + 1)} />
      </View>

      <ScrollView style={{ maxHeight: height * 0.3 }} contentContainerStyle={styles.body}>
        <Text style={styles.title} accessibilityRole="header">
          {step.title}
        </Text>
        <Text style={styles.instruction}>{step.instruction}</Text>
        {warning ? (
          <View style={styles.warning}>
            <View style={styles.warningHead}>
              <Ionicons name="warning" size={18} color={colors.danger} />
              <Text style={styles.warningTitle}>{t.assist.warning}</Text>
            </View>
            <Text style={styles.warningText}>{warning}</Text>
            {!confirmed ? (
              <Pressable
                onPress={() => setWarningRead((v) => !v)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: warningRead }}
                accessibilityLabel={t.assist.warningRead}
                style={styles.check}
                testID="warning-read"
              >
                <Ionicons name={warningRead ? 'checkbox' : 'square-outline'} size={22} color={colors.dangerText} />
                <Text style={styles.checkText}>{t.assist.warningRead}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.actions}>
        <View style={styles.row}>
          {proof ? (
            <View style={styles.flex}>
              <Button label={t.assist.proof} icon="document-text-outline" variant="secondary" onPress={onProof} testID="step-proof" />
            </View>
          ) : null}
          {canTakePhoto ? (
            <View style={styles.flex}>
              <Button
                label={photoCount > 0 ? t.assist.photoCount(photoCount) : t.assist.photo}
                icon="camera-outline"
                variant="secondary"
                onPress={onPhoto}
                testID="step-photo"
              />
            </View>
          ) : null}
        </View>
        {confirmed ? (
          <View style={styles.confirmed}>
            <Ionicons name="checkmark-circle" size={20} color={colors.online} />
            <Text style={styles.confirmedText}>{t.assist.confirmed}</Text>
          </View>
        ) : (
          <Button label={t.assist.confirm} icon="checkmark" onPress={onConfirm} disabled={blocked} testID="step-confirm" />
        )}
      </View>
    </View>
  );
}

function NavButton({ icon, label, disabled, onPress }: { icon: 'chevron-back' | 'chevron-forward'; label: string; disabled: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[styles.nav, disabled && styles.dim]}
    >
      <Ionicons name={icon} size={22} color={colors.brand} />
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1 },
  dim: { opacity: 0.3 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headTexts: { flex: 1, alignItems: 'center', gap: 6 },
  count: { fontSize: 12, fontWeight: '700', color: c.textMuted },
  progress: { alignSelf: 'stretch', height: 4, borderRadius: 2, backgroundColor: c.border, overflow: 'hidden' },
  progressDone: { height: 4, backgroundColor: c.accent },
  nav: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
  body: { gap: 8, paddingVertical: 8 },
  title: { fontFamily: fonts.serif, fontSize: 17, fontWeight: '700', color: c.brand },
  instruction: { fontSize: 14, lineHeight: 21, color: c.textBody },
  warning: { gap: 4, padding: 12, borderRadius: radius.md, backgroundColor: c.dangerSoft },
  warningHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  warningTitle: { fontSize: 13, fontWeight: '700', color: c.dangerText },
  warningText: { fontSize: 14, lineHeight: 20, color: c.text },
  check: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: TOUCH_MIN },
  checkText: { flex: 1, fontSize: 14, fontWeight: '600', color: c.text },
  actions: { gap: 8, paddingTop: 4 },
  row: { flexDirection: 'row', gap: 8 },
  confirmed: { minHeight: TOUCH_MIN, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  confirmedText: { fontSize: 14, fontWeight: '700', color: c.text },
}));
