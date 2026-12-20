import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BackHeader } from "@/components/BackHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import type { LegalDocumentContent } from "@/constants/legal";
import { useThemeColors } from "@/hooks/useThemeColors";

export function LegalDocument({ content }: { content: LegalDocumentContent }) {
  const colors = useThemeColors();

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex}>
        <BackHeader title={content.title} />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.column}>
            <ThemedText type="title" accessibilityRole="header">
              {content.title}
            </ThemedText>
            <ThemedText type="mono" style={{ color: colors.textMuted }}>
              Effective {content.effectiveDate}
            </ThemedText>
            <ThemedText style={styles.paragraph}>{content.intro}</ThemedText>

            {content.sections.map((section) => (
              <View key={section.heading} style={styles.section}>
                <ThemedText type="subtitle" accessibilityRole="header">
                  {section.heading}
                </ThemedText>
                {section.paragraphs?.map((paragraph) => (
                  <ThemedText key={paragraph} style={styles.paragraph}>
                    {paragraph}
                  </ThemedText>
                ))}
                {section.bullets?.map((bullet) => (
                  <View key={bullet} style={styles.bulletRow}>
                    <ThemedText style={{ color: colors.textMuted }}>•</ThemedText>
                    <ThemedText style={[styles.paragraph, styles.bulletText]}>{bullet}</ThemedText>
                  </View>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 48,
  },
  column: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    gap: 12,
  },
  section: {
    gap: 8,
    marginTop: 16,
  },
  paragraph: {
    fontSize: 15,
    lineHeight: 23,
  },
  bulletRow: {
    flexDirection: "row",
    gap: 8,
  },
  bulletText: {
    flex: 1,
  },
});
