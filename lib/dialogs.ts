import { Alert, Platform } from "react-native";

// react-native-web ships Alert.alert as a no-op, so any confirm/notice built
// on it silently does nothing in the browser. These route web through the
// browser's own dialogs instead.

type ConfirmOptions = {
  title: string;
  message?: string;
  confirmText: string;
  destructive?: boolean;
};

export function confirmAsync({ title, message, confirmText, destructive }: ConfirmOptions): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(window.confirm(message ? `${title}\n\n${message}` : title));
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
        { text: confirmText, style: destructive ? "destructive" : "default", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

export function showAlert(title: string, message?: string): void {
  if (Platform.OS === "web") {
    window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}
