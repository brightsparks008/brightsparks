import { Stack } from "expo-router";

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="home" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="progress" />
      <Stack.Screen name="name-settings" />
      <Stack.Screen name="grade-settings" />
      <Stack.Screen name="sound-settings" />
      <Stack.Screen name="puzzle-sets" />
      <Stack.Screen name="topic/[id]" />
      <Stack.Screen name="lesson/[id]" />
      <Stack.Screen name="lesson-result/[id]" />
      <Stack.Screen name="puzzle-set/[id]" />
      <Stack.Screen name="play/[id]" />
      <Stack.Screen name="result/[id]" />
      <Stack.Screen name="topics" />
      <Stack.Screen name="continue" />
    </Stack>
  );
}
