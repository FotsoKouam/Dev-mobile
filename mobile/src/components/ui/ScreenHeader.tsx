import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { fonts, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import { Ionicons } from './icon';

interface Props {
  title: string;
  onBack?: () => void;
  /** Action à droite du titre (ex. bouton « + »). */
  right?: React.ReactNode;
}

/** En-tête des écrans secondaires : flèche retour + titre serif. */
export function ScreenHeader({ title, onBack, right }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  return (
    <View style={styles.bar}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t.back}
          style={styles.back}
        >
          <Ionicons name="arrow-back" size={22} color={colors.brand} />
        </Pressable>
      ) : (
        <View style={styles.spacer} />
      )}
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.accentSoft,
  },
  back: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
  spacer: { width: 12, height: TOUCH_MIN },
  title: { flex: 1, fontFamily: fonts.serif, fontSize: 19, fontWeight: '700', color: c.brand },
}));
