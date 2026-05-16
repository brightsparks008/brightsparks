import React from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { router } from "expo-router";

interface BackButtonProps {
  onPress?: () => void;
  light?: boolean;
}

export function BackButton({ onPress, light = false }: BackButtonProps) {
  return (
    <Pressable
      onPress={onPress ?? (() => router.back())}
      style={({ pressed }) => [
        styles.button,
        light && styles.buttonLight,
        { opacity: pressed ? 0.7 : 1 }
      ]}
    >
      <Text style={[styles.arrow, light && styles.arrowLight]}>‹</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.25)"
  },
  buttonLight: {
    backgroundColor: "rgba(0,0,0,0.05)"
  },
  arrow: {
    fontSize: 28,
    fontWeight: "600",
    color: "#fff",
    marginTop: -4,
    marginLeft: -2
  },
  arrowLight: {
    color: "#1E293B"
  }
});
