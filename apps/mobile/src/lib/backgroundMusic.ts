import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer
} from "expo-audio";
import { Platform } from "react-native";
import backgroundMusicSource from "../../assets/sounds/background-music.mp3";
import {
  isMusicEnabledSync,
  loadMusicEnabled,
  subscribeMusicEnabled,
  loadMusicVolume,
  subscribeMusicVolume,
  isMusicVolumeSync
} from "./soundPreferences";

let player: AudioPlayer | null = null;
let audioModePromise: Promise<void> | null = null;

async function ensureAudioMode() {
  if (!audioModePromise) {
    audioModePromise =
      Platform.OS === "ios"
        ? setAudioModeAsync({
            playsInSilentMode: true,
            interruptionMode: "mixWithOthers"
          })
        : Promise.resolve();

    audioModePromise = audioModePromise.catch((error) => {
      audioModePromise = null;
      throw error;
    });
  }

  await audioModePromise;
}

function getOrCreatePlayer() {
  if (player) {
    return player;
  }

  player = createAudioPlayer(backgroundMusicSource, {
    keepAudioSessionActive: true
  });
  player.loop = true;
  player.volume = isMusicVolumeSync();
  return player;
}

function warnAudioFailure(error: unknown) {
  if (process.env.NODE_ENV !== "production") {
    console.warn("background music unavailable", error);
  }
}

export async function initBackgroundMusic() {
  try {
    const [enabled, volume] = await Promise.all([
      loadMusicEnabled(),
      loadMusicVolume()
    ]);
    
    // Subscribe to changes in music preference
    subscribeMusicEnabled((enabled) => {
      if (enabled) {
        startBackgroundMusic();
      } else {
        stopBackgroundMusic();
      }
    });

    subscribeMusicVolume((vol) => {
      if (player) {
        player.volume = vol;
      }
    });

    if (enabled) {
      await startBackgroundMusic();
    }
  } catch (error) {
    warnAudioFailure(error);
  }
}

export async function startBackgroundMusic() {
  try {
    if (!isMusicEnabledSync()) {
      return;
    }

    await ensureAudioMode();
    const p = getOrCreatePlayer();
    if (!p.playing) {
      p.play();
    }
  } catch (error) {
    warnAudioFailure(error);
  }
}

export function stopBackgroundMusic() {
  if (player && player.playing) {
    player.pause();
  }
}

export function setBackgroundMusicVolume(volume: number) {
  if (player) {
    player.volume = volume;
  }
}
