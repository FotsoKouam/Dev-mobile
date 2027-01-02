import React, { useEffect, useRef, useState } from 'react';
import {
  ViroAmbientLight,
  ViroARImageMarker,
  ViroARScene,
  ViroARTrackingTargets,
  ViroNode,
  ViroTrackingStateConstants,
} from '@reactvision/react-viro';
import { ArContent, type ArContentProps } from './ArContent';
import { arImages } from './ar-images';
import { placeAt, placeInFront, sideOf, type CameraView, type Placement, type Point, type Side } from './placement';

const LABEL = 'campusiaLabel';
const LABEL_WIDTH = 0.06;
const SEARCH_MS = 3500;

ViroARTrackingTargets.createTargets({
  [LABEL]: { source: arImages.label, orientation: 'Up', physicalWidth: LABEL_WIDTH },
});

export interface ArSceneProps extends ArContentProps {
  hidden: boolean;
  onPlaced: () => void;
  onSide: (side: Side | null) => void;
}

interface Props {
  sceneNavigator: { viroAppProps: ArSceneProps };
}

export function ArScene({ sceneNavigator }: Props) {
  const { hidden, onPlaced, onSide, ...content } = sceneNavigator.viroAppProps;
  const [tracking, setTracking] = useState(false);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const camera = useRef<CameraView | null>(null);
  const side = useRef<Side | null>(null);
  const placed = !!placement;

  const place = (next: Placement) => {
    setPlacement(next);
    onPlaced();
  };

  useEffect(() => {
    if (!tracking || placed) return undefined;
    const timer = setInterval(() => {
      if (!camera.current) return;
      setPlacement(placeInFront(camera.current));
      onPlaced();
    }, SEARCH_MS);
    return () => clearInterval(timer);
  }, [tracking, placed, onPlaced]);

  const onCameraMove = ({ position, forward }: CameraView) => {
    camera.current = { position, forward };
    if (!placement) return;
    const next = sideOf(placement.position, camera.current);
    if (next === side.current) return;
    side.current = next;
    onSide(next);
  };

  const onLabelFound = ({ position }: { position: Point }) => {
    if (camera.current) place(placeAt(position, camera.current));
  };

  return (
    <ViroARScene
      onTrackingUpdated={(state) => setTracking(state === ViroTrackingStateConstants.TRACKING_NORMAL)}
      onCameraTransformUpdate={onCameraMove}
    >
      <ViroAmbientLight color="#FFFFFF" />
      <ViroARImageMarker target={LABEL} onAnchorFound={onLabelFound} />
      {placement ? (
        <ViroNode position={placement.position} rotation={placement.rotation} scale={placement.scale} visible={!hidden}>
          <ArContent {...content} />
        </ViroNode>
      ) : null}
    </ViroARScene>
  );
}
