import React, { useImperativeHandle, useRef } from 'react';
import { ViroARSceneNavigator } from '@reactvision/react-viro';
import { ArScene, type ArSceneProps } from './ArScene';

const FIRST_SCENE = { scene: ArScene as unknown as () => React.JSX.Element };

export interface ArCamera {
  takePhoto: () => Promise<string>;
}

interface Props extends ArSceneProps {
  ref: React.Ref<ArCamera>;
  onFailure: () => void;
}

export function ArLayout({ ref, onFailure, ...scene }: Props) {
  const navigator = useRef<ViroARSceneNavigator>(null);
  useImperativeHandle(ref, () => ({
    takePhoto: async () => {
      const shot = await navigator.current?._takeScreenshot(`campusia-${Date.now()}`, false);
      if (!shot?.success) throw new Error('screenshot');
      return shot.url.startsWith('file://') ? shot.url : `file://${shot.url}`;
    },
  }));
  return (
    <ViroARSceneNavigator
      ref={navigator}
      autofocus
      initialScene={FIRST_SCENE}
      viroAppProps={scene}
      onARSessionError={onFailure}
      style={{ flex: 1 }}
    />
  );
}
