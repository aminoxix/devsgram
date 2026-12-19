import { StyleSheet } from "react-native";

// Phones never hit these; they keep content readable on tablets and on the
// web build, where screens would otherwise stretch edge to edge.
export const Layout = StyleSheet.create({
  readableColumn: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
  },
  formColumn: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
  },
});
