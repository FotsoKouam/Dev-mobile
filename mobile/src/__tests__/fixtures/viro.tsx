import React, { act } from 'react';
import { NativeModules, Pressable, Text, View } from 'react-native';

type Props = Record<string, any>;

export const viro = { scene: {} as Props, marker: {} as Props, screenshot: jest.fn(), support: jest.fn() };

const container = ({ children, visible, onClick, testID }: Props) => {
  if (visible === false) return null;
  return onClick ? (
    <Pressable testID={testID} onPress={() => onClick()}>
      {children}
    </Pressable>
  ) : (
    <View>{children}</View>
  );
};
const nothing = () => null;

class Navigator extends React.Component<Props> {
  _takeScreenshot = (...args: unknown[]) => viro.screenshot(...args);

  render() {
    const Scene = this.props.initialScene.scene;
    return <Scene sceneNavigator={{ viroAppProps: this.props.viroAppProps }} />;
  }
}

export const viroModule = {
  ViroARSceneNavigator: Navigator,
  ViroARScene: (props: Props) => {
    viro.scene = props;
    return <View>{props.children}</View>;
  },
  ViroARImageMarker: (props: Props) => {
    viro.marker = props;
    return null;
  },
  ViroNode: container,
  ViroImage: nothing,
  ViroText: ({ text }: Props) => <Text>{text}</Text>,
  ViroSpinner: nothing,
  ViroAmbientLight: nothing,
  ViroParticleEmitter: nothing,
  ViroAnimations: { registerAnimations: jest.fn() },
  ViroARTrackingTargets: { createTargets: jest.fn() },
  ViroTrackingStateConstants: { TRACKING_NORMAL: 3 },
  isARSupportedOnDevice: () => viro.support(),
};

NativeModules.VRTARSceneNavigatorModule = {};

export const moveCamera = (forward: [number, number, number] = [0, 0, -1]) =>
  act(async () => viro.scene.onCameraTransformUpdate({ position: [0, 0, 0], forward }));

export async function findLabel() {
  await act(async () => viro.scene.onTrackingUpdated(3, 1));
  await moveCamera();
  await act(async () => viro.marker.onAnchorFound({ position: [0, 0, -0.5] }));
}
