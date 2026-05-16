import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer
} from "expo-audio";
import { Platform } from "react-native";
import answerCorrectSound from "../../assets/sounds/puzzle/answer-correct.wav";
import answerWrongSound from "../../assets/sounds/puzzle/answer-wrong.wav";
import finishGoodSound from "../../assets/sounds/puzzle/finish-good.wav";
import finishGreatSound from "../../assets/sounds/puzzle/finish-great.wav";
import finishPracticeSound from "../../assets/sounds/puzzle/finish-practice.wav";
import startGoodLuckSound from "../../assets/sounds/puzzle/start-good-luck.wav";
import voiceBrightThinkingSound from "../../assets/sounds/sounds-no-video/bright thinking.mp4";
import voiceGoodJobSound from "../../assets/sounds/sounds-no-video/good job.mp4";
import voiceKeepTryingSound from "../../assets/sounds/sounds-no-video/keep trying.mp4";
import voiceLetsPlayAgainSound from "../../assets/sounds/sounds-no-video/lets play again.mp4";
import voiceOhNoSound from "../../assets/sounds/sounds-no-video/oh no.mp4";
import voiceSuperBrightSound from "../../assets/sounds/sounds-no-video/super bright.mp4";
import voiceYouDidItSound from "../../assets/sounds/sounds-no-video/you did it.mp4";
import {
  isSoundEffectsEnabledSync,
  loadSoundEffectsEnabled
} from "./soundPreferences";

export type SoundEffectName =
  | "start-good-luck"
  | "answer-correct"
  | "answer-wrong"
  | "finish-great"
  | "finish-good"
  | "finish-practice"
  | "voice-good-job"
  | "voice-bright-thinking"
  | "voice-keep-trying"
  | "voice-lets-play-again"
  | "voice-you-did-it"
  | "voice-happy"
  | "voice-curious"
  | "voice-sad";

const SOUND_EFFECT_SOURCES: Record<SoundEffectName, number> = {
  "start-good-luck": startGoodLuckSound,
  "answer-correct": answerCorrectSound,
  "answer-wrong": answerWrongSound,
  "finish-great": finishGreatSound,
  "finish-good": finishGoodSound,
  "finish-practice": finishPracticeSound,
  "voice-good-job": voiceGoodJobSound,
  "voice-bright-thinking": voiceBrightThinkingSound,
  "voice-keep-trying": voiceKeepTryingSound,
  "voice-lets-play-again": voiceLetsPlayAgainSound,
  "voice-you-did-it": voiceYouDidItSound,
  "voice-happy": voiceSuperBrightSound,
  "voice-curious": voiceBrightThinkingSound,
  "voice-sad": voiceOhNoSound
};

const VOICE_SOUND_EFFECT_NAMES: SoundEffectName[] = [
  "voice-good-job",
  "voice-bright-thinking",
  "voice-keep-trying",
  "voice-lets-play-again",
  "voice-you-did-it",
  "voice-happy",
  "voice-curious",
  "voice-sad"
];

const DEFAULT_PRELOAD_SOUND_EFFECTS: SoundEffectName[] = [
  "start-good-luck",
  "answer-correct",
  "answer-wrong",
  "finish-great",
  "finish-good",
  "finish-practice",
  "voice-good-job",
  "voice-bright-thinking",
  "voice-keep-trying",
  "voice-lets-play-again",
  "voice-you-did-it"
];

const VOICE_SOUND_EFFECTS = new Set<SoundEffectName>(VOICE_SOUND_EFFECT_NAMES);

const players = new Map<SoundEffectName, AudioPlayer>();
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

function getOrCreatePlayer(name: SoundEffectName) {
  const existingPlayer = players.get(name);
  if (existingPlayer) {
    return existingPlayer;
  }

  const player = createAudioPlayer(SOUND_EFFECT_SOURCES[name], {
    keepAudioSessionActive: false
  });
  player.volume = 1;
  players.set(name, player);
  return player;
}

function warnAudioFailure(error: unknown) {
  if (process.env.NODE_ENV !== "production") {
    console.warn("sound effect unavailable", error);
  }
}

function isVoiceSoundEffect(name: SoundEffectName) {
  return VOICE_SOUND_EFFECTS.has(name);
}

function hasPlayingVoiceSoundEffect() {
  return VOICE_SOUND_EFFECT_NAMES.some((name) => players.get(name)?.playing);
}

export async function preloadSoundEffects(
  names: readonly SoundEffectName[] = DEFAULT_PRELOAD_SOUND_EFFECTS
) {
  try {
    await loadSoundEffectsEnabled();
    if (!isSoundEffectsEnabledSync()) {
      return;
    }

    await ensureAudioMode();
    names.forEach((name) => {
      getOrCreatePlayer(name);
    });
  } catch (error) {
    warnAudioFailure(error);
  }
}

export async function playSoundEffect(name: SoundEffectName) {
  return playSoundEffectWithOptions(name);
}

type PlaySoundEffectOptions = {
  ignoreVoiceConcurrency?: boolean;
};

export async function playSoundEffectWithOptions(
  name: SoundEffectName,
  options: PlaySoundEffectOptions = {}
) {
  try {
    await loadSoundEffectsEnabled();
    if (!isSoundEffectsEnabledSync()) {
      return;
    }

    await ensureAudioMode();
    if (
      isVoiceSoundEffect(name) &&
      hasPlayingVoiceSoundEffect() &&
      !options.ignoreVoiceConcurrency
    ) {
      return;
    }

    const player = getOrCreatePlayer(name);
    await player.seekTo(0);
    player.play();
  } catch (error) {
    warnAudioFailure(error);
  }
}
