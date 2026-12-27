import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Button } from "@/components/Button";
import { ThemedText } from "@/components/ThemedText";
import { useThemeColors } from "@/hooks/useThemeColors";
import { getErrorMessage } from "@/lib/api";
import {
  REPORT_REASONS,
  TARGET_NOUNS,
  blockUser,
  reportContent,
  type ReportReason,
  type ReportTargetType,
} from "@/lib/moderation";

export type ModerationTarget = {
  type: ReportTargetType;
  /** Id of the reported item; for type USER, the user's id. */
  id: string;
  owner: { id: string; username: string | null };
};

type SheetProps = {
  target: ModerationTarget;
  onClose: () => void;
  /** After a successful block, e.g. to leave a screen that only showed their content. */
  onBlocked?: () => void;
};

type Step = "menu" | "reasons" | "reported" | "block";

// Mount it only while open (see ModerationMenuButton): every open starts
// fresh at the menu step without any reset logic.
export function ModerationSheet({ target, onClose, onBlocked }: SheetProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>("menu");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const noun = TARGET_NOUNS[target.type];
  const username = target.owner.username;
  const handle = username ? `@${username}` : "this account";

  const goTo = (next: Step) => {
    setError(null);
    setStep(next);
  };

  const submitReport = async (reason: ReportReason) => {
    setBusy(true);
    setError(null);
    try {
      await reportContent(target.type, target.id, reason);
      setStep("reported");
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't send your report. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const confirmBlock = async () => {
    if (!username) return;
    setBusy(true);
    setError(null);
    try {
      await blockUser({ id: target.owner.id, username });
      onClose();
      onBlocked?.();
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't block this account. Try again."));
      setBusy(false);
    }
  };

  const close = () => {
    if (!busy) onClose();
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={styles.container}>
        {/* A sibling behind the sheet, not its parent: wrapping the sheet's
            own buttons in a pressable backdrop nests <button>s on web. */}
        <Pressable
          style={[StyleSheet.absoluteFill, styles.backdrop]}
          onPress={close}
          accessibilityLabel="Close"
          accessibilityRole="button"
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 16) + 8,
            },
          ]}
        >
          {step === "menu" ? (
            <>
              <SheetRow
                icon="flag-outline"
                label={target.type === "USER" ? "Report account" : `Report this ${noun}`}
                onPress={() => goTo("reasons")}
              />
              {username ? (
                <SheetRow icon="ban-outline" label={`Block ${handle}`} danger onPress={() => goTo("block")} />
              ) : null}
              <SheetRow icon="close" label="Cancel" onPress={close} />
            </>
          ) : null}

          {step === "reasons" ? (
            <>
              <SheetHeading
                title={`Why are you reporting this ${noun}?`}
                body={`Reports are anonymous: ${handle} won't see who reported them.`}
              />
              {REPORT_REASONS.map((reason) => (
                <SheetRow
                  key={reason.value}
                  label={reason.label}
                  trailing="chevron-forward"
                  disabled={busy}
                  onPress={() => submitReport(reason.value)}
                />
              ))}
              {busy ? <ActivityIndicator style={styles.spinner} color={colors.textMuted} /> : null}
            </>
          ) : null}

          {step === "reported" ? (
            <>
              <Ionicons name="checkmark-circle-outline" size={32} color={colors.tint} style={styles.statusIcon} />
              <SheetHeading
                title="Thanks for letting us know"
                body={`We'll review this ${noun} against our Terms of Service and take it down if it breaks them.`}
              />
              <View style={styles.actions}>
                {username ? (
                  <Button label={`Block ${handle}`} variant="danger" onPress={() => goTo("block")} />
                ) : null}
                <Button label="Done" variant="outline" onPress={close} />
              </View>
            </>
          ) : null}

          {step === "block" ? (
            <>
              <SheetHeading
                title={`Block ${handle}?`}
                body="You won't see each other's profiles, commits, loops or stories, and they won't be able to message you. They won't be told. You can unblock them anytime in Settings."
              />
              <View style={styles.actions}>
                <Button label="Block" variant="danger" loading={busy} onPress={confirmBlock} />
                <Button label="Cancel" variant="outline" disabled={busy} onPress={close} />
              </View>
            </>
          ) : null}

          {error ? (
            <ThemedText type="muted" style={[styles.error, { color: colors.danger }]} accessibilityLiveRegion="polite">
              {error}
            </ThemedText>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function SheetHeading({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.heading}>
      <ThemedText type="defaultSemiBold" accessibilityRole="header">
        {title}
      </ThemedText>
      <ThemedText type="muted" style={styles.headingBody}>
        {body}
      </ThemedText>
    </View>
  );
}

function SheetRow({
  label,
  onPress,
  icon,
  trailing,
  danger,
  disabled,
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  trailing?: keyof typeof Ionicons.glyphMap;
  danger?: boolean;
  disabled?: boolean;
}) {
  const colors = useThemeColors();
  const color = danger ? colors.danger : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [styles.row, { opacity: pressed || disabled ? 0.6 : 1 }]}
    >
      {icon ? <Ionicons name={icon} size={20} color={color} /> : null}
      <ThemedText style={[styles.rowLabel, { color }]}>{label}</ThemedText>
      {trailing ? <Ionicons name={trailing} size={16} color={colors.textMuted} /> : null}
    </Pressable>
  );
}

type ButtonProps = {
  target: ModerationTarget;
  onBlocked?: () => void;
  /** Lets a screen pause autoplay (e.g. a story timer) while the sheet is up. */
  onOpenChange?: (open: boolean) => void;
  color?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
  /** Replaces the default "…" icon. */
  children?: ReactNode;
};

/** The "…" button that opens the report/block sheet for a piece of content or an account. */
export function ModerationMenuButton({ target, onBlocked, onOpenChange, color, size = 20, style, children }: ButtonProps) {
  const colors = useThemeColors();
  const [open, setOpen] = useState(false);

  const setOpenState = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  return (
    <>
      <Pressable
        onPress={() => setOpenState(true)}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={target.type === "USER" ? "Account options" : `More options for this ${TARGET_NOUNS[target.type]}`}
        style={style}
      >
        {children ?? <Ionicons name="ellipsis-horizontal" size={size} color={color ?? colors.textMuted} />}
      </Pressable>
      {open ? <ModerationSheet target={target} onClose={() => setOpenState(false)} onBlocked={onBlocked} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  backdrop: {
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  sheet: {
    width: "100%",
    maxWidth: 480,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  heading: {
    gap: 4,
    paddingTop: 8,
    paddingBottom: 12,
  },
  headingBody: {
    fontSize: 14,
    lineHeight: 20,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
  },
  rowLabel: {
    flex: 1,
  },
  actions: {
    gap: 10,
    paddingTop: 8,
  },
  statusIcon: {
    marginTop: 8,
  },
  spinner: {
    paddingVertical: 8,
  },
  error: {
    paddingTop: 12,
    fontSize: 14,
  },
});
