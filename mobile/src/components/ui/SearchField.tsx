import React from 'react';
import { TextInput, View } from 'react-native';
import { radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import { Ionicons } from './icon';

interface Props {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  /** Appelé quand l'utilisateur valide la saisie (touche de recherche du clavier). */
  onSubmit?: () => void;
}

export function SearchField({ value, onChangeText, placeholder, onSubmit }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.box}>
      <Ionicons name="search" size={18} color={colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={placeholder}
        style={styles.input}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        autoCorrect={false}
      />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: TOUCH_MIN,
    paddingHorizontal: 12,
    backgroundColor: c.surface,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: c.border,
  },
  input: { flex: 1, fontSize: 14, color: c.text, paddingVertical: 8 },
}));
