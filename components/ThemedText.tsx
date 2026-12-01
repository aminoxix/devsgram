import { Text, type TextProps, StyleSheet, useColorScheme } from 'react-native';

import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';

export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link' | 'muted' | 'mono';
};

export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default',
  ...rest
}: ThemedTextProps) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const palette = Colors[scheme];
  const overrideColor = scheme === 'light' ? lightColor : darkColor;
  const color =
    overrideColor ?? (type === 'muted' ? palette.textMuted : type === 'link' ? palette.tint : palette.text);

  return (
    <Text
      style={[
        { color },
        type === 'default' ? styles.default : undefined,
        type === 'title' ? styles.title : undefined,
        type === 'defaultSemiBold' ? styles.defaultSemiBold : undefined,
        type === 'subtitle' ? styles.subtitle : undefined,
        type === 'link' ? styles.link : undefined,
        type === 'muted' ? styles.muted : undefined,
        type === 'mono' ? styles.mono : undefined,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: Fonts.sans,
  },
  defaultSemiBold: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: Fonts.sansSemiBold,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontFamily: Fonts.sansBold,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 18,
    lineHeight: 24,
    fontFamily: Fonts.sansSemiBold,
  },
  link: {
    lineHeight: 24,
    fontSize: 15,
    fontFamily: Fonts.sansMedium,
    textDecorationLine: 'underline',
  },
  muted: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: Fonts.sans,
  },
  mono: {
    fontSize: 13,
    lineHeight: 20,
    fontFamily: Fonts.mono,
  },
});
