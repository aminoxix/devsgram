import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

// expo-secure-store's web implementation isn't reliable in this project's
// setup (throws "getValueWithKeyAsync is not a function" in the browser),
// so web falls back to localStorage directly instead. localStorage isn't as
// secure as the OS keychain, but it's the standard fallback for a web app
// and matches what SecureStore itself is documented to do under the hood.
// The backend is chosen once here rather than re-branched per call.
const backend =
  Platform.OS === "web"
    ? {
        getItemAsync: async (key: string) => {
          try {
            return localStorage.getItem(key);
          } catch {
            return null;
          }
        },
        setItemAsync: async (key: string, value: string) => {
          try {
            localStorage.setItem(key, value);
          } catch {
            // e.g. private browsing with storage disabled -- nothing to recover
          }
        },
        deleteItemAsync: async (key: string) => {
          try {
            localStorage.removeItem(key);
          } catch {
            // ignore
          }
        },
      }
    : SecureStore;

export function getItemAsync(key: string): Promise<string | null> {
  return backend.getItemAsync(key);
}

export function setItemAsync(key: string, value: string): Promise<void> {
  return backend.setItemAsync(key, value);
}

export function deleteItemAsync(key: string): Promise<void> {
  return backend.deleteItemAsync(key);
}
