import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/ui/Buttons';
import { Ionicons, type IconName } from '../../components/ui/icon';
import { useT } from '../../i18n';
import { routes } from '../../navigation/routes';
import { fonts, radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import { loadArLayout, useArSupport } from './ar-support';
import type { Notice } from './ArContent';
import type { ArCamera } from './ArLayout';
import { CameraScene } from './camera/CameraScene';
import { useObjectTracking } from './camera/use-object-tracking';
import { CodeDialog } from './CodeDialog';
import { PhotoAnnotator, type TakenPhoto } from './PhotoAnnotator';
import type { Side } from './placement';
import { StepCard } from './StepCard';
import { useAssistance } from './use-assistance';

const ArLayout = loadArLayout();
const HIDE_PANELS_MS = 250;
const QR_ONLY = { barcodeTypes: ['qr' as const] };
const MESSAGE_MS = 4000;
const WORLD_MESSAGE_MS = 2500;
const CONFIRMED_MS = 1700;
const SIDE_ICONS = { left: 'arrow-back', right: 'arrow-forward', up: 'arrow-up', down: 'arrow-down' } as const;

export function AssistanceScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const router = useRouter();
  const camera = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [focused, setFocused] = useState(false);
  const [torch, setTorch] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [taken, setTaken] = useState<TakenPhoto | null>(null);
  const [cardView, setCardView] = useState(false);
  const [readStep, setReadStep] = useState<number | null>(null);
  const [justConfirmed, setJustConfirmed] = useState<number | null>(null);
  const [placed, setPlaced] = useState(false);
  const [side, setSide] = useState<Side | null>(null);
  const [arFailed, setArFailed] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [viewSize, setViewSize] = useState({ width: 3, height: 4 });
  const arCamera = useRef<ArCamera>(null);
  const arSupported = useArSupport();
  const confirming = useRef(false);
  const taking = useRef(false);
  const a = useAssistance();
  const { message, setMessage, open } = a;

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => {
        setFocused(false);
        setPlaced(false);
        setSide(null);
      };
    }, []),
  );

  const openCode = useCallback((code: string) => void open(code), [open]);
  const unknownQr = useCallback(() => setMessage(t.assist.unknownQr), [setMessage, t]);
  const cameraReady = !!permission?.granted && !cameraError;
  const cameraOn = cameraReady && focused && !taken;
  const viroReady = !!ArLayout && !!arSupported && !arFailed;
  const viroOn = cameraOn && viroReady && !!a.sheet;
  const tracking = useObjectTracking({ enabled: cameraOn && !viroOn, activeCode: a.sheet?.code, onCode: openCode, onUnknownQr: unknownQr });
  const onPlaced = useCallback(() => setPlaced(true), []);
  const onArFailure = useCallback(() => {
    setArFailed(true);
    setMessage(t.assist.arUnavailable);
  }, [setMessage, t]);

  const takeArPhoto = async (): Promise<TakenPhoto> => {
    setCapturing(true);
    await new Promise((resolve) => setTimeout(resolve, HIDE_PANELS_MS));
    try {
      const uri = await arCamera.current!.takePhoto();
      return { uri, aspectRatio: viewSize.width / viewSize.height };
    } finally {
      setCapturing(false);
    }
  };

  const takeCameraPhoto = async (): Promise<TakenPhoto | null> => {
    const picture = await camera.current?.takePictureAsync({ quality: 0.5 });
    return picture ? { uri: picture.uri, aspectRatio: picture.width / picture.height } : null;
  };

  const takePhoto = async () => {
    if (taking.current) return;
    taking.current = true;
    try {
      const photo = viroOn ? await takeArPhoto() : await takeCameraPhoto();
      if (photo) {
        setPlaced(false);
        setSide(null);
        setTaken(photo);
      }
    } catch {
      setMessage(t.assist.photoFailed);
    } finally {
      taking.current = false;
    }
  };

  const closeSheet = () => {
    tracking.forget();
    setPlaced(false);
    setSide(null);
    setCardView(false);
    setReadStep(null);
    setJustConfirmed(null);
    a.close();
  };

  const finished = !!a.intervention?.finishedAt;
  const step = a.sheet?.steps[a.stepIndex];
  const proof = step?.proof;
  const tracked = viroOn ? placed : cameraOn && !viroReady && tracking.placed;
  const inWorld = !cardView && (viroOn || (tracked && (!!a.sheet || a.loading || !!message)));
  const objectSide = viroOn ? side : tracking.side;
  const notice: Notice | null =
    justConfirmed !== null
      ? { kind: 'success', text: t.assist.stepConfirmed(justConfirmed + 1) }
      : message
        ? { kind: message === t.assist.photoSaved ? 'success' : 'info', text: message }
        : null;

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), inWorld ? WORLD_MESSAGE_MS : MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [message, inWorld, setMessage]);

  useEffect(() => {
    if (justConfirmed === null) return undefined;
    const timer = setTimeout(() => setJustConfirmed(null), CONFIRMED_MS);
    return () => clearTimeout(timer);
  }, [justConfirmed]);

  const confirmInWorld = async () => {
    if (confirming.current) return;
    confirming.current = true;
    const index = a.stepIndex;
    if (await a.confirm()) setJustConfirmed(index);
    confirming.current = false;
  };
  const photoCount = a.intervention?.photos.filter((p) => p.stepIndex === a.stepIndex).length ?? 0;
  const confirmed = !!a.intervention?.confirmedSteps[a.stepIndex];
  const openIntervention = () => {
    if (a.intervention) router.push(routes.intervention(a.intervention.id));
  };
  const openProof = () => {
    if (proof) router.push(routes.reference({ name: proof.documentName, page: proof.page, excerpt: proof.excerpt, location: a.sheet?.spaceName }));
  };

  const scene = {
    intervention: a.intervention,
    stepIndex: a.stepIndex,
    warningRead: readStep === a.stepIndex,
    notice,
    onWarningRead: () => setReadStep(a.stepIndex),
    onStepChange: a.setStepIndex,
    onProof: openProof,
    onPhoto: () => void takePhoto(),
    onConfirm: () => void confirmInWorld(),
    onSeeIntervention: openIntervention,
    onScanAnother: closeSheet,
  };

  return (
    <View style={styles.root}>
      {viroOn && a.sheet ? (
        <View
          style={styles.fill}
          onLayout={(e) => setViewSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
          testID="ar-scene"
        >
          <ArLayout
            ref={arCamera}
            onFailure={onArFailure}
            hidden={cardView || capturing}
            onPlaced={onPlaced}
            onSide={setSide}
            sheet={a.sheet}
            {...scene}
          />
        </View>
      ) : cameraOn ? (
        <CameraView
          ref={camera}
          style={styles.fill}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={QR_ONLY}
          onBarcodeScanned={tracking.onBarcodeScanned}
          onMountError={() => setCameraError(true)}
          onLayout={(e) => tracking.onLayout(e.nativeEvent.layout.width, e.nativeEvent.layout.height)}
          testID="ar-camera"
        />
      ) : null}
      {inWorld && !viroOn ? <CameraScene places={tracking.places} sheet={a.sheet} {...scene} /> : null}

      <SafeAreaView style={styles.fill} pointerEvents="box-none">
        <View style={styles.bar}>
          <RoundButton
            icon={a.sheet ? 'close' : 'arrow-back'}
            label={a.sheet ? t.assist.close : t.back}
            onPress={a.sheet ? closeSheet : () => (router.canGoBack() ? router.back() : router.navigate(routes.chat))}
          />
          <View style={styles.barTexts}>
            <Text style={styles.barTitle} accessibilityRole="header" numberOfLines={1}>
              {a.sheet?.name ?? t.assist.title}
            </Text>
            {a.sheet?.location ? (
              <Text style={styles.barSubtitle} numberOfLines={1}>
                {a.sheet.location}
              </Text>
            ) : null}
          </View>
          {cameraReady && !viroOn ? (
            <RoundButton icon={torch ? 'flash' : 'flash-outline'} label={torch ? t.assist.torchOff : t.assist.torchOn} onPress={() => setTorch((v) => !v)} />
          ) : null}
          <RoundButton icon="time-outline" label={t.assist.history} onPress={() => router.push(routes.interventions)} />
        </View>

        {message && !(inWorld && tracked) ? (
          <Text style={styles.message} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {message}
          </Text>
        ) : null}

        {inWorld && !tracked ? (
          <View style={styles.side} accessibilityLiveRegion="polite" testID="ar-aim">
            <ActivityIndicator color="#FFFFFF" />
            <Text style={styles.sideText}>{t.assist.aimLabel}</Text>
          </View>
        ) : null}

        {inWorld && tracked && objectSide ? (
          <View style={styles.side} accessibilityLiveRegion="polite" testID="object-side">
            <Ionicons name={SIDE_ICONS[objectSide]} size={22} color="#FFFFFF" />
            <Text style={styles.sideText}>{t.assist.lookTo[objectSide]}</Text>
          </View>
        ) : null}

        <View style={styles.middle} pointerEvents="none">
          {cameraReady && !a.sheet ? <View style={styles.scanFrame} accessible accessibilityLabel={t.assist.scanFrame} /> : null}
        </View>

        {inWorld ? (
          a.sheet ? (
            <Pressable
              onPress={() => setCardView(true)}
              accessibilityRole="button"
              accessibilityLabel={t.assist.cardView}
              style={({ pressed }) => [styles.toCard, pressed && styles.pressed]}
              testID="show-card"
            >
              <Ionicons name="reader-outline" size={20} color="#FFFFFF" />
              <Text style={styles.sideText}>{t.assist.cardShort}</Text>
            </Pressable>
          ) : null
        ) : (
          <View style={styles.panel}>
            {a.loading ? (
              <View style={styles.center}>
                <ActivityIndicator color={colors.accent} />
                <Text style={styles.panelBody}>{t.assist.loading}</Text>
              </View>
            ) : a.sheet && a.intervention && finished ? (
              <View style={styles.center}>
                <Ionicons name="checkmark-circle" size={40} color={colors.online} />
                <Text style={styles.panelTitle}>{t.assist.doneTitle}</Text>
                <Text style={styles.panelBody}>{t.assist.doneBody(a.sheet.steps.length)}</Text>
                <View style={styles.stack}>
                  <Button label={t.assist.seeHistory} icon="list-outline" onPress={openIntervention} testID="see-intervention" />
                  <Button label={t.assist.scanAnother} icon="scan-outline" variant="secondary" onPress={closeSheet} />
                </View>
              </View>
            ) : a.sheet && a.intervention ? (
              <>
                {tracked ? <Button label={t.assist.arView} icon="cube-outline" variant="secondary" onPress={() => setCardView(false)} testID="show-ar" /> : null}
                <StepCard
                  sheet={a.sheet}
                  stepIndex={a.stepIndex}
                  confirmed={confirmed}
                  photoCount={photoCount}
                  canTakePhoto={cameraReady}
                  onStepChange={a.setStepIndex}
                  onProof={openProof}
                  onPhoto={() => void takePhoto()}
                  onConfirm={() => void a.confirm()}
                />
              </>
            ) : (
              <View style={styles.center}>
                <Text style={styles.panelTitle}>{permission && !permission.granted ? t.assist.permissionTitle : t.assist.scanTitle}</Text>
                <Text style={styles.panelBody}>
                  {cameraError ? t.assist.cameraFailed : permission && !permission.granted ? t.assist.permissionBody : t.assist.scanBody}
                </Text>
                <View style={styles.stack}>
                  {permission && !permission.granted ? (
                    <Button
                      label={permission.canAskAgain ? t.assist.permissionAllow : t.assist.permissionSettings}
                      icon="camera-outline"
                      onPress={() => void (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
                      testID="camera-permission"
                    />
                  ) : null}
                  <Button label={t.assist.enterCode} icon="keypad-outline" variant="secondary" onPress={() => setCodeOpen(true)} testID="enter-code" />
                </View>
              </View>
            )}
          </View>
        )}
      </SafeAreaView>

      {codeOpen ? (
        <CodeDialog
          onClose={() => setCodeOpen(false)}
          onSubmit={(code) => {
            setCodeOpen(false);
            openCode(code);
          }}
        />
      ) : null}
      {taken ? (
        <PhotoAnnotator
          photo={taken}
          onCancel={() => setTaken(null)}
          onSave={(photo) => {
            setTaken(null);
            void a.savePhoto(photo);
          }}
        />
      ) : null}
    </View>
  );
}

function RoundButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.round, pressed && styles.pressed]}>
      <Ionicons name={icon} size={22} color="#FFFFFF" />
    </Pressable>
  );
}

const OVER_CAMERA = 'rgba(0,31,63,0.78)';
const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: '#001F3F' },
  fill: { ...StyleSheet.absoluteFill },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10 },
  barTexts: { flex: 1, minHeight: TOUCH_MIN, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.lg, backgroundColor: OVER_CAMERA },
  barTitle: { fontFamily: fonts.serif, fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  barSubtitle: { fontSize: 12, color: '#CBD5E1' },
  round: { width: TOUCH_MIN, height: TOUCH_MIN, borderRadius: TOUCH_MIN / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: OVER_CAMERA },
  pressed: { opacity: 0.6 },
  message: {
    alignSelf: 'center',
    maxWidth: '92%',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: c.accentSoft,
    color: c.warningText,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  side: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 8,
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: OVER_CAMERA,
  },
  toCard: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 8,
    minHeight: TOUCH_MIN,
    margin: 12,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    backgroundColor: OVER_CAMERA,
  },
  sideText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scanFrame: { width: 220, height: 220, borderRadius: radius.lg, borderWidth: 3, borderColor: c.accent },
  panel: { margin: 10, padding: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: c.accent, backgroundColor: c.surface },
  center: { alignItems: 'center', gap: 8, paddingVertical: 6 },
  stack: { alignSelf: 'stretch', gap: 8, marginTop: 6 },
  panelTitle: { fontFamily: fonts.serif, fontSize: 17, fontWeight: '700', color: c.brand, textAlign: 'center' },
  panelBody: { fontSize: 14, lineHeight: 20, color: c.textBody, textAlign: 'center' },
}));
