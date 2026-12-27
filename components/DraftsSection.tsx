import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { ThemedText } from "@/components/ThemedText";
import { useThemeColors } from "@/hooks/useThemeColors";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { confirmAsync, showAlert } from "@/lib/dialogs";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import type { Commit } from "@/types/commit";

type Props = {
  drafts: Commit[];
  /** Called after a draft is published or deleted so the parent can refetch. */
  onChanged: () => void;
};

export function DraftsSection({ drafts, onChanged }: Props) {
  const colors = useThemeColors();
  const [busyId, setBusyId] = useState<string | null>(null);

  if (drafts.length === 0) return null;

  const run = async (draftId: string, action: () => Promise<unknown>, failure: string) => {
    setBusyId(draftId);
    try {
      await action();
      onChanged();
    } catch (e) {
      showAlert(failure, getErrorMessage(e, "Try again in a moment."));
    } finally {
      setBusyId(null);
    }
  };

  const publish = (draft: Commit) =>
    run(
      draft.id,
      () =>
        apiFetch("/commit/update", {
          method: "POST",
          body: {
            id: draft.id,
            title: draft.title,
            content: draft.content,
            assets: draft.assets ?? [],
            tags: draft.tags ?? [],
            published: true,
          },
        }),
      "Couldn't publish draft",
    );

  const remove = async (draft: Commit) => {
    const ok = await confirmAsync({
      title: "Delete this draft?",
      message: "This can't be undone.",
      confirmText: "Delete",
      destructive: true,
    });
    if (!ok) return;
    await run(
      draft.id,
      () => apiFetch("/commit/delete", { method: "DELETE", body: { id: draft.id } }),
      "Couldn't delete draft",
    );
  };

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Ionicons name="create-outline" size={16} color={colors.textMuted} />
        <ThemedText type="defaultSemiBold">Drafts</ThemedText>
        <ThemedText type="muted">{drafts.length}</ThemedText>
      </View>
      <View style={[styles.list, { borderColor: colors.border }]}>
        {drafts.map((draft, index) => (
          <View
            key={draft.id}
            style={[
              styles.row,
              index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
            ]}
          >
            <View style={styles.rowText}>
              <ThemedText numberOfLines={1}>{draft.title || "Untitled"}</ThemedText>
              {draft.updatedAt ? (
                <ThemedText type="muted" style={styles.timestamp}>
                  Edited {formatRelativeTime(draft.updatedAt)}
                </ThemedText>
              ) : null}
            </View>
            {busyId === draft.id ? (
              <ActivityIndicator size="small" color={colors.textMuted} />
            ) : (
              <>
                <Pressable onPress={() => publish(draft)} hitSlop={8} accessibilityRole="button">
                  <ThemedText type="link" style={styles.action}>
                    Publish
                  </ThemedText>
                </Pressable>
                <Pressable
                  onPress={() => remove(draft)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete draft ${draft.title}`}
                >
                  <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
                </Pressable>
              </>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  list: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  timestamp: {
    fontSize: 12,
    lineHeight: 16,
  },
  action: {
    fontSize: 14,
  },
});
