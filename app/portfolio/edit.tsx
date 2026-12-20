import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { confirmAsync } from "@/lib/dialogs";
import type { Portfolio, PortfolioBlock, PortfolioBlockType } from "@/types/portfolio";
import { Limits } from "@/constants/limits";

const BLOCK_TYPES: { type: PortfolioBlockType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { type: "TEXT", label: "Text", icon: "document-text-outline" },
  { type: "IMAGE", label: "Image", icon: "image-outline" },
  { type: "PROJECT_LINK", label: "Project", icon: "link-outline" },
  { type: "EMBED", label: "Embed", icon: "code-slash-outline" },
];

function blockPreview(block: PortfolioBlock): string {
  switch (block.type) {
    case "TEXT":
      return String(block.content.text ?? "");
    case "IMAGE":
      return String(block.content.caption || block.content.imageUrl || "");
    case "PROJECT_LINK":
      return String(block.content.label || block.content.url || "");
    case "EMBED":
      return String(block.content.url ?? "");
  }
}

// Editor fields, flattened to plain strings regardless of block type -- only
// the handful relevant to the currently-selected `type` are ever read when
// building the request body (see `buildContent` below).
type FormFields = { text: string; imageUrl: string; caption: string; label: string; url: string };
const EMPTY_FIELDS: FormFields = { text: "", imageUrl: "", caption: "", label: "", url: "" };

function fieldsFromContent(type: PortfolioBlockType, content: Record<string, unknown>): FormFields {
  switch (type) {
    case "TEXT":
      return { ...EMPTY_FIELDS, text: String(content.text ?? "") };
    case "IMAGE":
      return { ...EMPTY_FIELDS, imageUrl: String(content.imageUrl ?? ""), caption: String(content.caption ?? "") };
    case "PROJECT_LINK":
      return { ...EMPTY_FIELDS, label: String(content.label ?? ""), url: String(content.url ?? "") };
    case "EMBED":
      return { ...EMPTY_FIELDS, url: String(content.url ?? "") };
  }
}

function buildContent(type: PortfolioBlockType, fields: FormFields): Record<string, unknown> {
  switch (type) {
    case "TEXT":
      return { text: fields.text.trim() };
    case "IMAGE":
      return { imageUrl: fields.imageUrl.trim(), caption: fields.caption.trim() || undefined };
    case "PROJECT_LINK":
      return { label: fields.label.trim(), url: fields.url.trim() };
    case "EMBED":
      return { url: fields.url.trim() };
  }
}

function isFormValid(type: PortfolioBlockType, fields: FormFields): boolean {
  switch (type) {
    case "TEXT":
      return fields.text.trim().length > 0;
    case "IMAGE":
      return fields.imageUrl.trim().length > 0;
    case "PROJECT_LINK":
      return fields.label.trim().length > 0 && fields.url.trim().length > 0;
    case "EMBED":
      return fields.url.trim().length > 0;
  }
}

export default function PortfolioEditScreen() {
  const router = useRouter();
  const borderColor = useThemeColor({}, "border");
  const mutedColor = useThemeColor({}, "textMuted");
  const textColor = useThemeColor({}, "text");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");
  const dangerColor = useThemeColor({}, "danger");

  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const [savingTitle, setSavingTitle] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formType, setFormType] = useState<PortfolioBlockType>("TEXT");
  const [fields, setFields] = useState<FormFields>(EMPTY_FIELDS);
  const [submittingBlock, setSubmittingBlock] = useState(false);
  const [reordering, setReordering] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<Portfolio | null>("/portfolio/me");
      setPortfolio(data);
      setTitleInput(data?.title ?? "");
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't load your portfolio."));
    } finally {
      setLoaded(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const createOrSaveTitle = async () => {
    const trimmed = titleInput.trim();
    if (!trimmed || savingTitle) return;
    setSavingTitle(true);
    setError(null);
    try {
      if (portfolio) {
        await apiFetch("/portfolio", { method: "PATCH", body: { title: trimmed } });
        await load();
      } else {
        const created = await apiFetch<Portfolio>("/portfolio", { method: "POST", body: { title: trimmed } });
        setPortfolio(created);
      }
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't save the title."));
    } finally {
      setSavingTitle(false);
    }
  };

  const openAddForm = () => {
    setEditingBlockId(null);
    setFormType("TEXT");
    setFields(EMPTY_FIELDS);
    setFormOpen(true);
  };

  const openEditForm = (block: PortfolioBlock) => {
    setEditingBlockId(block.id);
    setFormType(block.type);
    setFields(fieldsFromContent(block.type, block.content));
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingBlockId(null);
  };

  const submitBlock = async () => {
    if (!isFormValid(formType, fields) || submittingBlock) return;
    setSubmittingBlock(true);
    setError(null);
    const content = buildContent(formType, fields);
    try {
      if (editingBlockId) {
        await apiFetch(`/portfolio/blocks/${editingBlockId}`, { method: "PATCH", body: { content } });
      } else {
        await apiFetch("/portfolio/blocks", { method: "POST", body: { type: formType, content } });
      }
      closeForm();
      await load();
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't save that block."));
    } finally {
      setSubmittingBlock(false);
    }
  };

  const deleteBlock = async (blockId: string) => {
    const ok = await confirmAsync({
      title: "Delete block?",
      message: "This can't be undone.",
      confirmText: "Delete",
      destructive: true,
    });
    if (!ok) return;
    try {
      await apiFetch(`/portfolio/blocks/${blockId}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't delete that block."));
    }
  };

  const moveBlock = async (index: number, direction: -1 | 1) => {
    if (!portfolio || reordering) return;
    const target = index + direction;
    if (target < 0 || target >= portfolio.blocks.length) return;
    const blockIds = portfolio.blocks.map((b) => b.id);
    [blockIds[index], blockIds[target]] = [blockIds[target], blockIds[index]];
    setReordering(true);
    setError(null);
    try {
      await apiFetch("/portfolio/blocks/reorder", { method: "PATCH", body: { blockIds } });
      await load();
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't reorder blocks."));
    } finally {
      setReordering(false);
    }
  };

  if (!loaded) return null;

  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <ThemedView style={styles.flex}>
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          {/* replace, not back(): this screen is only ever reached from /profile (both
              entry points push it), and replace is what reliably re-focuses /profile
              with fresh data on Expo web -- back() left it on the wrong tab. */}
          <Pressable onPress={() => router.replace("/profile")} hitSlop={8}>
            <ThemedText style={{ color: mutedColor }}>Done</ThemedText>
          </Pressable>
          <ThemedText type="defaultSemiBold">Portfolio</ThemedText>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <ThemedText type="muted">Title</ThemedText>
          <View style={styles.titleRow}>
            <TextInput
              value={titleInput}
              onChangeText={setTitleInput}
              maxLength={Limits.portfolioTitle}
              placeholder="My developer portfolio"
              placeholderTextColor={mutedColor}
              style={[styles.input, styles.titleInput, { borderColor, color: textColor }]}
            />
            <Pressable
              onPress={createOrSaveTitle}
              disabled={!titleInput.trim() || savingTitle || titleInput.trim() === portfolio?.title}
              style={[
                styles.saveTitleButton,
                {
                  backgroundColor: accentColor,
                  opacity:
                    !titleInput.trim() || savingTitle || titleInput.trim() === portfolio?.title ? 0.6 : 1,
                },
              ]}
            >
              <ThemedText style={{ color: onAccentColor }}>
                {savingTitle ? (portfolio ? "Saving…" : "Creating…") : portfolio ? "Save" : "Create"}
              </ThemedText>
            </Pressable>
          </View>

          {error ? (
            <ThemedText type="muted" style={{ color: dangerColor }}>
              {error}
            </ThemedText>
          ) : null}

          {portfolio ? (
            <>
              <View style={styles.blocksHeader}>
                <ThemedText type="muted">Blocks</ThemedText>
                <Pressable onPress={openAddForm} hitSlop={8} style={styles.addBlockButton}>
                  <Ionicons name="add-circle-outline" size={16} color={accentColor} />
                  <ThemedText type="link">Add block</ThemedText>
                </Pressable>
              </View>

              {portfolio.blocks.length === 0 ? (
                <ThemedText type="muted">No blocks yet -- add one below.</ThemedText>
              ) : (
                portfolio.blocks.map((block, index) => (
                  <View key={block.id} style={[styles.blockRow, { borderColor }]}>
                    <View style={styles.blockMoveColumn}>
                      <Pressable onPress={() => moveBlock(index, -1)} disabled={index === 0} hitSlop={6}>
                        <Ionicons
                          name="chevron-up"
                          size={16}
                          color={index === 0 ? borderColor : mutedColor}
                        />
                      </Pressable>
                      <Pressable
                        onPress={() => moveBlock(index, 1)}
                        disabled={index === portfolio.blocks.length - 1}
                        hitSlop={6}
                      >
                        <Ionicons
                          name="chevron-down"
                          size={16}
                          color={index === portfolio.blocks.length - 1 ? borderColor : mutedColor}
                        />
                      </Pressable>
                    </View>
                    <Pressable style={styles.blockContent} onPress={() => openEditForm(block)}>
                      <ThemedText type="mono" style={{ color: mutedColor }}>
                        {BLOCK_TYPES.find((b) => b.type === block.type)?.label ?? block.type}
                      </ThemedText>
                      <ThemedText numberOfLines={2}>{blockPreview(block)}</ThemedText>
                    </Pressable>
                    <Pressable onPress={() => deleteBlock(block.id)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={18} color={dangerColor} />
                    </Pressable>
                  </View>
                ))
              )}
            </>
          ) : (
            <ThemedText type="muted">
              Give your portfolio a title and create it, then add blocks below.
            </ThemedText>
          )}

          {formOpen ? (
            <View style={[styles.form, { borderColor }]}>
              <View style={styles.typeChips}>
                {BLOCK_TYPES.map((bt) => (
                  <Pressable
                    key={bt.type}
                    onPress={() => !editingBlockId && setFormType(bt.type)}
                    disabled={!!editingBlockId}
                    style={[
                      styles.typeChip,
                      { borderColor },
                      formType === bt.type ? { backgroundColor: accentColor, borderColor: accentColor } : null,
                    ]}
                  >
                    <Ionicons
                      name={bt.icon}
                      size={14}
                      color={formType === bt.type ? onAccentColor : mutedColor}
                    />
                    <ThemedText
                      type="mono"
                      style={formType === bt.type ? { color: onAccentColor } : { color: mutedColor }}
                    >
                      {bt.label}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>

              {formType === "TEXT" ? (
                <TextInput
                  value={fields.text}
                  onChangeText={(text) => setFields((f) => ({ ...f, text }))}
                  placeholder="Write something about your work…"
                  placeholderTextColor={mutedColor}
                  multiline
                  style={[styles.input, styles.multilineInput, { borderColor, color: textColor }]}
                />
              ) : null}

              {formType === "IMAGE" ? (
                <>
                  <TextInput
                    value={fields.imageUrl}
                    onChangeText={(imageUrl) => setFields((f) => ({ ...f, imageUrl }))}
                    placeholder="https://… image URL"
                    placeholderTextColor={mutedColor}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    style={[styles.input, { borderColor, color: textColor }]}
                  />
                  <TextInput
                    value={fields.caption}
                    onChangeText={(caption) => setFields((f) => ({ ...f, caption }))}
                    placeholder="Caption (optional)"
                    placeholderTextColor={mutedColor}
                    style={[styles.input, { borderColor, color: textColor }]}
                  />
                </>
              ) : null}

              {formType === "PROJECT_LINK" ? (
                <>
                  <TextInput
                    value={fields.label}
                    onChangeText={(label) => setFields((f) => ({ ...f, label }))}
                    placeholder="Project name"
                    placeholderTextColor={mutedColor}
                    style={[styles.input, { borderColor, color: textColor }]}
                  />
                  <TextInput
                    value={fields.url}
                    onChangeText={(url) => setFields((f) => ({ ...f, url }))}
                    placeholder="https://…"
                    placeholderTextColor={mutedColor}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    style={[styles.input, { borderColor, color: textColor }]}
                  />
                </>
              ) : null}

              {formType === "EMBED" ? (
                <TextInput
                  value={fields.url}
                  onChangeText={(url) => setFields((f) => ({ ...f, url }))}
                  placeholder="https://… embed URL"
                  placeholderTextColor={mutedColor}
                  autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                  style={[styles.input, { borderColor, color: textColor }]}
                />
              ) : null}

              <View style={styles.formActions}>
                <Pressable onPress={closeForm} style={[styles.formButton, { borderColor }]}>
                  <ThemedText>Cancel</ThemedText>
                </Pressable>
                <Pressable
                  onPress={submitBlock}
                  disabled={!isFormValid(formType, fields) || submittingBlock}
                  style={[
                    styles.formButton,
                    {
                      backgroundColor: accentColor,
                      opacity: !isFormValid(formType, fields) || submittingBlock ? 0.6 : 1,
                    },
                  ]}
                >
                  <ThemedText style={{ color: onAccentColor }}>
                    {submittingBlock
                      ? editingBlockId
                        ? "Saving…"
                        : "Adding…"
                      : editingBlockId
                        ? "Save block"
                        : "Add block"}
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          ) : null}
        </ScrollView>
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerSpacer: {
    width: 50,
  },
  body: {
    padding: 20,
    gap: 10,
    paddingBottom: 60,
  },
  titleRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  input: {
    height: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
  },
  titleInput: {
    flex: 1,
  },
  multilineInput: {
    height: 90,
    paddingTop: 12,
    textAlignVertical: "top",
  },
  saveTitleButton: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  blocksHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
  },
  addBlockButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  blockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  blockMoveColumn: {
    gap: 2,
  },
  blockContent: {
    flex: 1,
    gap: 2,
  },
  form: {
    marginTop: 14,
    padding: 14,
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  typeChips: {
    flexDirection: "row",
    gap: 8,
  },
  typeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
  },
  formActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  formButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
});
