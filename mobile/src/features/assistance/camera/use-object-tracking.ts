import { useCallback, useEffect, useRef, useState } from 'react';
import type { BarcodeScanningResult } from 'expo-camera';
import { Gyroscope } from 'expo-sensors';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import { blendPose, placePanel, poseFromCorners, sideOf, turnPose, type PanelSpot, type PanelTransform, type Pose, type Side } from './pose';
import { codeFromQr } from '../qr';

const LOST_AFTER_MS = 900;
const GYRO_INTERVAL_MS = 33;
const SMOOTHING = 0.45;
const REOPEN_AFTER_MS = 1500;

const SPOTS = {
  frame: { x: 0, y: 0, z: 0 },
  above: { x: 0, y: -194, z: -45 },
  below: { x: 0, y: 222, z: -30 },
  trail: { x: -100, y: -6, z: -15 },
  tools: { x: 104, y: 0, z: -15 },
} satisfies Record<string, PanelSpot>;
export type PanelName = keyof typeof SPOTS;
export type PanelPlaces = Record<PanelName, SharedValue<PanelTransform>>;

const HIDDEN: PanelTransform = { x: 0, y: 0, scale: 1, rotateX: 0, rotateY: 0, rotateZ: 0, visible: false };

interface Options {
  enabled: boolean;
  activeCode?: string;
  onCode: (code: string) => void;
  onUnknownQr: () => void;
}

export function useObjectTracking({ enabled, activeCode, onCode, onUnknownQr }: Options) {
  const [placed, setPlaced] = useState(false);
  const [side, setSide] = useState<Side | null>(null);
  const pose = useRef<Pose | null>(null);
  const view = useRef({ width: 0, height: 0 });
  const hasGyro = useRef(false);
  const lastSeen = useRef<{ code: string; at: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const places: PanelPlaces = {
    frame: useSharedValue(HIDDEN),
    above: useSharedValue(HIDDEN),
    below: useSharedValue(HIDDEN),
    trail: useSharedValue(HIDDEN),
    tools: useSharedValue(HIDDEN),
  };
  const placesRef = useRef(places);

  const draw = useCallback(() => {
    const current = pose.current;
    if (!current) return;
    for (const name of Object.keys(SPOTS) as PanelName[]) {
      placesRef.current[name].set(placePanel(current, SPOTS[name], view.current));
    }
    setSide(sideOf(current, view.current));
  }, []);

  const forget = useCallback(() => {
    pose.current = null;
    setPlaced(false);
    setSide(null);
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    let subscription: { remove: () => void } | null = null;
    let last = 0;
    void (async () => {
      try {
        if (!(await Gyroscope.isAvailableAsync()) || !active) return;
        hasGyro.current = true;
        Gyroscope.setUpdateInterval(GYRO_INTERVAL_MS);
        subscription = Gyroscope.addListener((rate) => {
          const now = Date.now();
          const seconds = now - last < 250 ? (now - last) / 1000 : 0;
          last = now;
          if (!pose.current || seconds === 0) return;
          pose.current = turnPose(pose.current, rate, seconds);
          draw();
        });
      } catch {
      }
    })();
    return () => {
      active = false;
      hasGyro.current = false;
      subscription?.remove();
      if (timer.current) clearTimeout(timer.current);
      forget();
    };
  }, [enabled, draw, forget]);

  const onBarcodeScanned = useCallback(
    (result: BarcodeScanningResult) => {
      const code = codeFromQr(result.data);
      if (!code) {
        if (!activeCode) onUnknownQr();
        return;
      }
      if (activeCode && code !== activeCode) return;
      const seen = poseFromCorners(result.cornerPoints ?? [], view.current);
      if (seen) {
        pose.current = blendPose(pose.current, seen, SMOOTHING);
        draw();
        setPlaced(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          if (!hasGyro.current) forget();
        }, LOST_AFTER_MS);
      }
      const now = Date.now();
      const sameObject = lastSeen.current?.code === code && now - lastSeen.current.at < REOPEN_AFTER_MS;
      lastSeen.current = { code, at: now };
      if (!activeCode && !sameObject) onCode(code);
    },
    [activeCode, draw, forget, onCode, onUnknownQr],
  );

  const onLayout = useCallback((width: number, height: number) => {
    view.current = { width, height };
  }, []);

  return { placed, side, places, onBarcodeScanned, onLayout, forget };
}
