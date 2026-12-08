import { View, type ViewProps, StyleSheet, useColorScheme } from 'react-native';

import { Colors } from '@/constants/Colors';

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
  /** 'background' (default, page background) or 'surface' (a hairline-bordered card). */
  variant?: 'background' | 'surface';
};

export function ThemedView({
  style,
  lightColor,
  darkColor,
  variant = 'background',
  ...otherProps
}: ThemedViewProps) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const palette = Colors[scheme];
  const overrideColor = scheme === 'light' ? lightColor : darkColor;
  const backgroundColor = overrideColor ?? (variant === 'surface' ? palette.surface : palette.background);

  return (
    <View
      style={[
        { backgroundColor },
        variant === 'surface' ? [styles.surface, { borderColor: palette.border }] : undefined,
        style,
      ]}
      {...otherProps}
    />
  );
}

const styles = StyleSheet.create({
  surface: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
  },
});
