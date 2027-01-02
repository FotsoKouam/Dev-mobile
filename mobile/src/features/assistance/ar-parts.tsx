import React from 'react';
import { ViroImage, ViroNode, ViroText } from '@reactvision/react-viro';
import { fonts } from '../../theme/campus';
import './ar-animations';
import { arButtons, arCards, arImages } from './ar-images';

const PIXELS_PER_UNIT = 100;
const SHARPNESS = 3;
const CARD_EDGE = 20;
const START: [number, number, number] = [0.3, 0.3, 0.3];
export const CARD_WIDTH = 270;
export const BUTTON_HEIGHT = 58;

const units = (pixels: number) => pixels / PIXELS_PER_UNIT;
export const at = (x: number, y: number, layer = 0): [number, number, number] => [units(x), units(y), layer * 0.01];

interface PictureProps {
  source: number;
  width: number;
  height: number;
  x?: number;
  y?: number;
  layer?: number;
}

export function Picture({ source, width, height, x = 0, y = 0, layer = 0 }: PictureProps) {
  return (
    <ViroImage
      source={source}
      width={units(width)}
      height={units(height)}
      position={at(x, y, layer)}
      renderingOrder={layer}
    />
  );
}

interface LabelProps {
  text: string;
  size: number;
  color: string;
  width: number;
  height: number;
  x?: number;
  y?: number;
  lines?: number;
  bold?: boolean;
  serif?: boolean;
  align?: 'left' | 'center';
}

export function Label({ text, size, color, width, height, x = 0, y = 0, lines = 1, bold = false, serif = false, align = 'left' }: LabelProps) {
  return (
    <ViroText
      text={text}
      position={at(x, y, 3)}
      renderingOrder={3}
      scale={[1 / SHARPNESS, 1 / SHARPNESS, 1]}
      width={units(width * SHARPNESS)}
      height={units(height * SHARPNESS)}
      maxLines={lines}
      textClipMode="None"
      style={{
        fontSize: size * SHARPNESS,
        fontFamily: serif ? fonts.serif : fonts.sans,
        fontWeight: bold ? '700' : '400',
        color,
        textAlign: align,
        textAlignVertical: 'center',
      }}
    />
  );
}

export function Appear({ x = 0, y = 0, children }: { x?: number; y?: number; children: React.ReactNode }) {
  return (
    <ViroNode position={at(x, y)} scale={START} animation={{ name: 'appear', run: true, loop: false }}>
      {children}
    </ViroNode>
  );
}

export function Card({ kind, height }: { kind: keyof typeof arCards; height: number }) {
  const { top, middle, bottom } = arCards[kind];
  const edge = (height - CARD_EDGE) / 2;
  return (
    <>
      <Picture source={top} width={CARD_WIDTH} height={CARD_EDGE} y={edge} />
      <Picture source={middle} width={CARD_WIDTH} height={height - 2 * CARD_EDGE} />
      <Picture source={bottom} width={CARD_WIDTH} height={CARD_EDGE} y={-edge} />
    </>
  );
}

interface ArButtonProps {
  label: string;
  icon: number;
  tone?: keyof typeof arButtons;
  pulse?: boolean;
  y: number;
  onPress: () => void;
  testID?: string;
}

const LETTER_WIDTH = 8.6;
const ICON_SPACE = 30;

export function ArButton({ label, icon, tone = 'primary', pulse = false, y, onPress, testID }: ArButtonProps) {
  const textWidth = label.length * LETTER_WIDTH;
  return (
    <ViroNode position={at(0, y)} animation={{ name: 'pulse', run: pulse, loop: true }} onClick={onPress} testID={testID}>
      <Picture source={arButtons[tone]} width={CARD_WIDTH} height={BUTTON_HEIGHT} />
      <Picture source={icon} width={22} height={22} x={-(textWidth + ICON_SPACE) / 2 + 11} y={3} layer={2} />
      <Label
        text={label}
        size={16}
        bold
        color={tone === 'success' ? '#FFFFFF' : '#13263F'}
        width={textWidth + 20}
        height={24}
        x={ICON_SPACE / 2}
        y={3}
        align="center"
      />
    </ViroNode>
  );
}

export function Arrow({ success, y }: { success: boolean; y: number }) {
  return (
    <ViroNode position={at(0, y)} animation={{ name: 'bounce', run: true, loop: true }}>
      <Picture source={success ? arImages.arrowSuccess : arImages.arrow} width={30} height={30} />
    </ViroNode>
  );
}

export function Ripple({ y }: { y: number }) {
  return (
    <ViroNode position={at(0, y, 1)} scale={[0.7, 0.7, 1]} animation={{ name: 'rippleOut', run: true, loop: true }}>
      <Picture source={arImages.ripple} width={50} height={50} layer={1} />
    </ViroNode>
  );
}
