import React from 'react';
import { Image, Pressable, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { radius } from '../../theme/campus';
import { makeStyles } from '../../theme/theme';
import type { PhotoMarker } from '../../types/assistance';

interface Props {
  uri: string;
  aspectRatio: number;
  markers: PhotoMarker[];
  label: string;
  onAddMarker?: (marker: PhotoMarker) => void;
  testID?: string;
}

const MARKER = 28;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function AnnotatedPhoto({ uri, aspectRatio, markers, label, onAddMarker, testID }: Props) {
  const styles = useStyles();
  const { height: screenHeight } = useWindowDimensions();
  const frame = [styles.frame, { aspectRatio, maxWidth: screenHeight * 0.55 * aspectRatio }];
  const size = React.useRef({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    size.current = e.nativeEvent.layout;
  };
  const picture = (
    <>
      <Image source={{ uri }} style={styles.image} resizeMode="cover" accessibilityIgnoresInvertColors />
      {markers.map((m, i) => (
        <View
          key={`${i}-${m.x}-${m.y}`}
          pointerEvents="none"
          style={[styles.marker, { left: `${m.x * 100}%`, top: `${m.y * 100}%` }]}
        >
          <Text style={styles.markerText}>{i + 1}</Text>
        </View>
      ))}
    </>
  );
  if (!onAddMarker) {
    return (
      <View style={frame} accessible accessibilityRole="image" accessibilityLabel={label} testID={testID}>
        {picture}
      </View>
    );
  }
  return (
    <Pressable
      onLayout={onLayout}
      onPress={(e) => {
        const { width, height } = size.current;
        const { locationX, locationY } = e.nativeEvent;
        if (width > 0 && height > 0 && Number.isFinite(locationX) && Number.isFinite(locationY)) {
          onAddMarker({ x: clamp(locationX / width), y: clamp(locationY / height) });
        }
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={frame}
      testID={testID}
    >
      {picture}
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  frame: { width: '100%', alignSelf: 'center', borderRadius: radius.md, overflow: 'hidden', backgroundColor: c.border },
  image: { width: '100%', height: '100%' },
  marker: {
    position: 'absolute',
    width: MARKER,
    height: MARKER,
    marginLeft: -MARKER / 2,
    marginTop: -MARKER / 2,
    borderRadius: MARKER / 2,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#B93636',
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
}));
