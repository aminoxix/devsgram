import Ionicons from "@expo/vector-icons/Ionicons";

import { useThemeColor } from "@/hooks/useThemeColor";
import type { VerificationTier } from "@/types/user";

const ICON_BY_TIER: Partial<Record<VerificationTier, keyof typeof Ionicons.glyphMap>> = {
  VERIFIED: "checkmark-circle",
  PORTFOLIO: "briefcase",
};

type Props = {
  tier: VerificationTier;
  size?: number;
};

export function VerificationBadge({ tier, size = 13 }: Props) {
  const tintColor = useThemeColor({}, "tint");
  const icon = ICON_BY_TIER[tier];
  if (!icon) return null;

  return <Ionicons name={icon} size={size} color={tintColor} />;
}
