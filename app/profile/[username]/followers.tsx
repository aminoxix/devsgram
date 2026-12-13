import { useLocalSearchParams } from "expo-router";

import { FollowListScreen } from "@/components/FollowListScreen";

export default function FollowersScreen() {
  const { username, userId } = useLocalSearchParams<{ username: string; userId?: string }>();
  return <FollowListScreen username={username} kind="followers" userId={userId} />;
}
