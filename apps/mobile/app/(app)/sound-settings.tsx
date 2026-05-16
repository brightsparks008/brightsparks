import { useEffect, useState } from "react";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { CurvedHeader } from "../../src/features/shared/CurvedHeader";
import { GameBackground } from "../../src/features/shared/GameBackground";
import { GameButton } from "../../src/features/shared/GameButton";
import {
  isMusicEnabledSync,
  isSoundEffectsEnabledSync,
  loadMusicEnabled,
  loadSoundEffectsEnabled,
  setMusicEnabled,
  setSoundEffectsEnabled,
  subscribeMusicEnabled,
  subscribeSoundEffectsEnabled,
  isMusicVolumeSync,
  loadMusicVolume,
  setMusicVolume,
  subscribeMusicVolume
} from "../../src/lib/soundPreferences";
import { playSoundEffect, preloadSoundEffects } from "../../src/lib/soundEffects";
import { startBackgroundMusic, stopBackgroundMusic } from "../../src/lib/backgroundMusic";
import { KIDS_COLORS } from "../../src/theme/colors";

export default function SoundSettingsScreen() {
  const { width } = useWindowDimensions();
  const isLandscape = width > 768;
  const [enabled, setEnabled] = useState(isSoundEffectsEnabledSync());
  const [musicEnabled, setMusicEnabledState] = useState(isMusicEnabledSync());
  const [musicVolume, setMusicVolumeState] = useState(isMusicVolumeSync());
  const [isUpdating, setIsUpdating] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    void loadSoundEffectsEnabled().then((value) => {
      if (isActive) {
        setEnabled(value);
      }
    });

    void loadMusicEnabled().then((value) => {
      if (isActive) {
        setMusicEnabledState(value);
      }
    });

    void loadMusicVolume().then((value) => {
      if (isActive) {
        setMusicVolumeState(value);
      }
    });

    const unsubscribeSfx = subscribeSoundEffectsEnabled((value) => {
      if (isActive) {
        setEnabled(value);
      }
    });

    const unsubscribeMusic = subscribeMusicEnabled((value) => {
      if (isActive) {
        setMusicEnabledState(value);
      }
    });

    const unsubscribeVolume = subscribeMusicVolume((value) => {
      if (isActive) {
        setMusicVolumeState(value);
      }
    });

    return () => {
      isActive = false;
      unsubscribeSfx();
      unsubscribeMusic();
      unsubscribeVolume();
    };
  }, []);

  async function updateSoundEffects(nextEnabled: boolean) {
    if (isUpdating || nextEnabled === enabled) {
      return;
    }

    setIsUpdating(true);
    setStatus(null);

    try {
      await setSoundEffectsEnabled(nextEnabled);
      setStatus(nextEnabled ? "Sound effects are on." : "Sound effects are off.");

      if (nextEnabled) {
        await preloadSoundEffects(["voice-good-job"]);
        await playSoundEffect("voice-good-job");
      }
    } finally {
      setIsUpdating(false);
    }
  }

  async function updateMusic(nextEnabled: boolean) {
    if (isUpdating || nextEnabled === musicEnabled) {
      return;
    }

    setIsUpdating(true);
    setStatus(null);

    try {
      await setMusicEnabled(nextEnabled);
      setStatus(nextEnabled ? "Background music is on." : "Background music is off.");

      if (nextEnabled) {
        await startBackgroundMusic();
      } else {
        stopBackgroundMusic();
      }
    } finally {
      setIsUpdating(false);
    }
  }

  async function updateMusicVolume(nextVolume: number) {
    if (isUpdating || nextVolume === musicVolume) {
      return;
    }

    setIsUpdating(true);
    try {
      await setMusicVolume(nextVolume);
    } finally {
      setIsUpdating(false);
    }
  }

  async function playTestCue() {
    if (!enabled) {
      setStatus("Turn on Sound Effects to hear the test cue.");
      return;
    }

    setStatus("Playing test cue...");
    await preloadSoundEffects(["voice-good-job"]);
    await playSoundEffect("voice-good-job");
    setStatus("Test cue played.");
  }

  return (
    <GameBackground theme="cream">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <CurvedHeader color={KIDS_COLORS.blue} bottomPadding={32}>
          <View style={[styles.headerRow, isLandscape && styles.maxWidthContainer]}>
            <Pressable onPress={() => router.back()} style={styles.backButton}>
              <Text style={styles.backButtonText}>{"<"}</Text>
            </Pressable>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>Audio Setup</Text>
              <Text style={styles.headerTitle}>Settings</Text>
              <Text style={styles.headerSubtitle}>
                Control gameplay cues for classroom quiet time or parent preference.
              </Text>
            </View>
          </View>
        </CurvedHeader>

        <View style={[styles.mainContent, isLandscape && styles.maxWidthContainer]}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Sound Effects</Text>
            <Text style={styles.cardBody}>
              Puzzle and voice cues react instantly when this setting changes. Gameplay still works
              with sound turned off.
            </Text>

            <View style={styles.toggleContainer}>
              <Pressable
                onPress={() => void updateSoundEffects(true)}
                disabled={isUpdating}
                style={({ pressed }) => [
                  styles.toggleOption,
                  enabled ? styles.toggleOptionActive : styles.toggleOptionInactive,
                  pressed && styles.toggleOptionPressed
                ]}
              >
                <Text style={enabled ? styles.toggleTextActive : styles.toggleTextInactive}>ON</Text>
              </Pressable>
              <Pressable
                onPress={() => void updateSoundEffects(false)}
                disabled={isUpdating}
                style={({ pressed }) => [
                  styles.toggleOption,
                  !enabled ? styles.toggleOptionActive : styles.toggleOptionInactive,
                  pressed && styles.toggleOptionPressed
                ]}
              >
                <Text style={!enabled ? styles.toggleTextActive : styles.toggleTextInactive}>OFF</Text>
              </Pressable>
            </View>

            {status ? (
              <Text style={[styles.statusText, enabled ? styles.statusOn : styles.statusOff]}>
                {status}
              </Text>
            ) : null}

            <GameButton
              label="Play Test Sound"
              variant="outline"
              size="lg"
              fullWidth
              disabled={!enabled}
              onPress={() => void playTestCue()}
            />
          </View>

          <View style={[styles.card, { marginTop: 20 }]}>
            <Text style={styles.cardTitle}>Background Music</Text>
            <Text style={styles.cardBody}>
              Gentle music to keep the learning mood bright. Can be turned off
              without affecting sound effects.
            </Text>

            <View style={styles.toggleContainer}>
              <Pressable
                onPress={() => void updateMusic(true)}
                disabled={isUpdating}
                style={({ pressed }) => [
                  styles.toggleOption,
                  musicEnabled ? styles.toggleOptionActive : styles.toggleOptionInactive,
                  pressed && styles.toggleOptionPressed
                ]}
              >
                <Text style={musicEnabled ? styles.toggleTextActive : styles.toggleTextInactive}>ON</Text>
              </Pressable>
              <Pressable
                onPress={() => void updateMusic(false)}
                disabled={isUpdating}
                style={({ pressed }) => [
                  styles.toggleOption,
                  !musicEnabled ? styles.toggleOptionActive : styles.toggleOptionInactive,
                  pressed && styles.toggleOptionPressed
                ]}
              >
                <Text style={!musicEnabled ? styles.toggleTextActive : styles.toggleTextInactive}>OFF</Text>
              </Pressable>
            </View>

            {musicEnabled && (
              <>
                <Text style={[styles.cardTitle, { marginTop: 16, fontSize: 16 }]}>Volume</Text>
                <Text style={styles.cardBody}>Adjust the music volume to your comfort.</Text>
                <View style={styles.toggleContainer}>
                  <Pressable
                    onPress={() => void updateMusicVolume(0.1)}
                    disabled={isUpdating}
                    style={({ pressed }) => [
                      styles.toggleOption,
                      musicVolume <= 0.15 ? styles.toggleOptionActive : styles.toggleOptionInactive,
                      pressed && styles.toggleOptionPressed
                    ]}
                  >
                    <Text style={musicVolume <= 0.15 ? styles.toggleTextActive : styles.toggleTextInactive}>Low</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void updateMusicVolume(0.3)}
                    disabled={isUpdating}
                    style={({ pressed }) => [
                      styles.toggleOption,
                      musicVolume > 0.15 && musicVolume <= 0.4 ? styles.toggleOptionActive : styles.toggleOptionInactive,
                      pressed && styles.toggleOptionPressed
                    ]}
                  >
                    <Text style={musicVolume > 0.15 && musicVolume <= 0.4 ? styles.toggleTextActive : styles.toggleTextInactive}>Medium</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void updateMusicVolume(0.7)}
                    disabled={isUpdating}
                    style={({ pressed }) => [
                      styles.toggleOption,
                      musicVolume > 0.4 ? styles.toggleOptionActive : styles.toggleOptionInactive,
                      pressed && styles.toggleOptionPressed
                    ]}
                  >
                    <Text style={musicVolume > 0.4 ? styles.toggleTextActive : styles.toggleTextInactive}>High</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </GameBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40
  },
  maxWidthContainer: {
    maxWidth: 900,
    width: "100%",
    alignSelf: "center"
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.2)"
  },
  backButtonText: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "800"
  },
  headerCopy: {
    flex: 1,
    gap: 6
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: "800",
    color: "rgba(255,255,255,0.85)",
    textTransform: "uppercase",
    letterSpacing: 0.5
  },
  headerTitle: {
    fontSize: 30,
    fontWeight: "900",
    color: "#fff"
  },
  headerSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: "rgba(255,255,255,0.9)",
    fontWeight: "600",
    maxWidth: 420
  },
  mainContent: {
    padding: 20,
    marginTop: -18
  },
  card: {
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 28,
    padding: 22,
    gap: 18,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 5
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: KIDS_COLORS.text
  },
  cardBody: {
    fontSize: 14,
    lineHeight: 20,
    color: KIDS_COLORS.textMuted,
    fontWeight: "600"
  },
  toggleContainer: {
    backgroundColor: KIDS_COLORS.surfaceAlt,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: KIDS_COLORS.border,
    padding: 4,
    flexDirection: "row",
    gap: 8
  },
  toggleOption: {
    flex: 1,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 46
  },
  toggleOptionActive: {
    backgroundColor: KIDS_COLORS.primary
  },
  toggleOptionInactive: {
    backgroundColor: "transparent"
  },
  toggleOptionPressed: {
    opacity: 0.85
  },
  toggleTextActive: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "900"
  },
  toggleTextInactive: {
    color: KIDS_COLORS.textMuted,
    fontSize: 16,
    fontWeight: "800"
  },
  statusText: {
    fontSize: 13,
    fontWeight: "800",
    textAlign: "center"
  },
  statusOn: {
    color: KIDS_COLORS.green
  },
  statusOff: {
    color: KIDS_COLORS.textMuted
  }
});

