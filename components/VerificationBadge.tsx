import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { useThemeColor } from "@/hooks/useThemeColor";
import { FEATURES } from "@/lib/features";
import type { VerificationTier } from "@/types/user";

const ICON_BY_TIER: Partial<Record<VerificationTier, keyof typeof Ionicons.glyphMap>> = {
  VERIFIED: "checkmark-circle",
  PORTFOLIO: "briefcase",
  // Only used when `allowUpgrade` is set -- elsewhere NONE renders nothing,
  // same as before, so other users' commits/profiles stay uncluttered.
  NONE: "add-circle-outline",
};

const TITLE_BY_TIER: Partial<Record<VerificationTier, string>> = {
  VERIFIED: "Verified account",
  PORTFOLIO: "Portfolio",
};

const DESCRIPTION_BY_TIER: Partial<Record<VerificationTier, string>> = {
  VERIFIED: "This account has been verified by devsgram.",
  PORTFOLIO: "This user has published a portfolio.",
};

type Props = {
  tier: VerificationTier;
  size?: number;
  // Only the viewer's own badge should offer this -- showing a "build a
  // portfolio" CTA on every other NONE-tier user's commit/profile would be
  // noise, not a useful upsell.
  allowUpgrade?: boolean;
};

export function VerificationBadge({ tier, size = 13, allowUpgrade = false }: Props) {
  const router = useRouter();
  const tintColor = useThemeColor({}, "tint");
  const mutedColor = useThemeColor({}, "textMuted");
  const surfaceColor = useThemeColor({}, "surface");
  const textColor = useThemeColor({}, "text");
  const borderColor = useThemeColor({}, "border");
  const icon =
    tier === "NONE" ? (allowUpgrade && FEATURES.portfolio ? ICON_BY_TIER.NONE : undefined) : ICON_BY_TIER[tier];
  const title = TITLE_BY_TIER[tier];
  const description = DESCRIPTION_BY_TIER[tier];
  const [infoVisible, setInfoVisible] = useState(false);

  if (!icon) return null;

  if (tier === "NONE") {
    return (
      <Pressable
        onPress={() => router.push("/portfolio/upgrade")}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Build a portfolio to get verified"
      >
        <Ionicons name={icon} size={size} color={mutedColor} />
      </Pressable>
    );
  }

  const showInfo = () => setInfoVisible(true);
  const hideInfo = () => setInfoVisible(false);

  return (
    <>
      <Pressable
        onPress={showInfo}
        // Native has no hover; web gets the same info popover on hover so it
        // behaves like a conventional tooltip there too.
        onHoverIn={Platform.OS === "web" ? showInfo : undefined}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${description}`}
      >
        <Ionicons name={icon} size={size} color={tintColor} />
      </Pressable>
      <Modal visible={infoVisible} transparent animationType="fade" onRequestClose={hideInfo}>
        <Pressable style={styles.backdrop} onPress={hideInfo}>
          {/* Swallow the press so tapping the card itself doesn't dismiss it */}
          <Pressable style={[styles.card, { backgroundColor: surfaceColor, borderColor }]}>
            <View style={styles.cardHeader}>
              <Ionicons name={icon} size={18} color={tintColor} />
              <Text style={[styles.cardTitle, { color: textColor }]}>{title}</Text>
            </View>
            <Text style={[styles.cardBody, { color: mutedColor }]}>{description}</Text>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  card: {
    width: "100%",
    maxWidth: 300,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    gap: 8,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  cardBody: {
    fontSize: 14,
    lineHeight: 20,
  },
});
