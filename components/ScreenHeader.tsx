import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useThemeColor } from '@/hooks/useThemeColor';

type Props = {
  title: string;
  subtitle?: string;
  /** Optional accessory rendered on the trailing edge, e.g. a compose button. */
  right?: ReactNode;
};

export function ScreenHeader({ title, subtitle, right }: Props) {
  const borderColor = useThemeColor({}, 'border');

  return (
    <ThemedView style={[styles.container, { borderBottomColor: borderColor }]}>
      <View style={styles.row}>
        <View style={styles.titles}>
          <ThemedText type="title">{title}</ThemedText>
          {subtitle ? <ThemedText type="muted">{subtitle}</ThemedText> : null}
        </View>
        {right}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titles: {
    flex: 1,
    flexShrink: 1,
    gap: 4,
  },
});
