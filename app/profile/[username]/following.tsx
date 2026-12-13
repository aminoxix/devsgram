import { useLocalSearchParams } from "expo-router";

import { FollowListScreen } from "@/components/FollowListScreen";

export default function FollowingScreen() {
  const { username, userId } = useLocalSearchParams<{ username: string; userId?: string }>();
  return <FollowListScreen username={username} kind="following" userId={userId} />;
}
