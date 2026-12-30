import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme/theme';

/** Losange avec un point au centre : repère de la réponse et des références sur les maquettes. */
export function DiamondIcon({ size = 16 }: { size?: number }) {
  const { colors } = useTheme();
  const side = size * 0.62;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityElementsHidden importantForAccessibility="no">
      <View
        style={{
          width: side,
          height: side,
          borderWidth: 1.5,
          borderColor: colors.brand,
          borderRadius: 2,
          transform: [{ rotate: '45deg' }],
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: 3, height: 3, borderRadius: 1.5, backgroundColor: colors.brand }} />
      </View>
    </View>
  );
}
