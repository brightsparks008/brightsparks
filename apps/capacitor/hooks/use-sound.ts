"use client"

import { useCallback, useEffect, useRef, useState } from "react"

function playNote(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  volume: number,
  type: OscillatorType = "sine",
) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.type = type
  osc.frequency.setValueAtTime(freq, startTime)
  gain.gain.setValueAtTime(volume, startTime)
  gain.gain.linearRampToValueAtTime(0.001, startTime + duration)
  osc.start(startTime)
  osc.stop(startTime + duration)
}

const VOICE_CLIPS = {
  goodJob: "/sounds-no-video/good job.mp4",
  superBright: "/sounds-no-video/super bright.mp4",
  ohNo: "/sounds-no-video/oh no.mp4",
  keepTrying: "/sounds-no-video/keep trying.mp4",
  youDidIt: "/sounds-no-video/you did it.mp4",
  letsPlayAgain: "/sounds-no-video/lets play again.mp4",
  brightThinking: "/sounds-no-video/bright thinking.mp4",
} as const

const BACKGROUND_MUSIC_SRC = "/background-music.mp3"
const CLICK_SOUND_SRC = "/on-click.m4a"
const CLICK_SOUND_VOLUME = 0.9
const CLICK_SOUND_THROTTLE_MS = 70
const DEFAULT_MUSIC_VOLUME = 0.25
const VOICE_CLIP_VOLUME = 0.85
const LOCAL_STORAGE_KEYS = {
  musicEnabled: "mobile:musicEnabled",
  musicVolume: "mobile:musicVolume",
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

let globalBgMusic: HTMLAudioElement | null = null;
let globalVoiceAudio: HTMLAudioElement | null = null;
let globalAudioContext: AudioContext | null = null;
let globalClickAudio: HTMLAudioElement | null = null;
let globalLastClickSoundAt = 0;

let globalMusicEnabled = true;
let globalMusicVolume = DEFAULT_MUSIC_VOLUME;
let hasLoadedStorage = false;

const settingsEventTarget = new EventTarget();

type PlayClipOptions = {
  interrupt?: boolean
  volume?: number
}

export function useSound() {
  const [musicEnabled, setMusicEnabledState] = useState(globalMusicEnabled)
  const [musicVolume, setMusicVolumeState] = useState(globalMusicVolume)

  useEffect(() => {
    if (typeof window !== "undefined" && !hasLoadedStorage) {
      const storedEnabled = localStorage.getItem(LOCAL_STORAGE_KEYS.musicEnabled)
      if (storedEnabled !== null) {
        globalMusicEnabled = storedEnabled === "1"
      }
      const storedVol = localStorage.getItem(LOCAL_STORAGE_KEYS.musicVolume)
      if (storedVol !== null) {
        globalMusicVolume = parseFloat(storedVol)
      }
      hasLoadedStorage = true
    }
    
    setMusicEnabledState(globalMusicEnabled)
    setMusicVolumeState(globalMusicVolume)

    const handleSettingsChange = () => {
      setMusicEnabledState(globalMusicEnabled)
      setMusicVolumeState(globalMusicVolume)
    }

    settingsEventTarget.addEventListener("settings-change", handleSettingsChange)
    return () => settingsEventTarget.removeEventListener("settings-change", handleSettingsChange)
  }, [])

  const getAudioContext = useCallback(() => {
    if (!globalAudioContext) {
      globalAudioContext = new (window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    }
    return globalAudioContext
  }, [])

  const playSuccessSound = useCallback(() => {
    try {
      const ctx = getAudioContext()
      const now = ctx.currentTime
      // Happy ascending C-E-G chord with sparkle overtone
      playNote(ctx, 523.25, now, 0.35, 0.22, "sine")        // C5
      playNote(ctx, 659.25, now + 0.08, 0.3, 0.2, "sine")   // E5
      playNote(ctx, 783.99, now + 0.16, 0.28, 0.18, "sine")  // G5
      playNote(ctx, 1046.5, now + 0.22, 0.2, 0.1, "triangle") // C6 sparkle
    } catch {
      // Audio not supported or blocked
    }
  }, [getAudioContext])

  const playErrorSound = useCallback(() => {
    try {
      const ctx = getAudioContext()
      const now = ctx.currentTime
      // Gentle descending "boo-boop"
      playNote(ctx, 330, now, 0.18, 0.18, "sine")       // E4
      playNote(ctx, 262, now + 0.12, 0.22, 0.15, "sine") // C4
    } catch {
      // Audio not supported or blocked
    }
  }, [getAudioContext])

  const playClickSound = useCallback(() => {
    try {
      const now = Date.now()
      if (now - globalLastClickSoundAt < CLICK_SOUND_THROTTLE_MS) {
        return
      }
      globalLastClickSoundAt = now

      if (!globalClickAudio) {
        globalClickAudio = new Audio(CLICK_SOUND_SRC)
        globalClickAudio.preload = "auto"
      }

      const clickAudio = globalClickAudio.cloneNode(true) as HTMLAudioElement
      clickAudio.currentTime = 0
      clickAudio.volume = CLICK_SOUND_VOLUME
      clickAudio.play().catch(() => { /* blocked or not supported */ })
    } catch {
      // Audio not supported or blocked
    }
  }, [])

  const playStreakSound = useCallback(() => {
    try {
      const ctx = getAudioContext()
      const now = ctx.currentTime
      // Quick ascending power-up trill
      playNote(ctx, 587.33, now, 0.12, 0.18, "square")      // D5
      playNote(ctx, 698.46, now + 0.06, 0.12, 0.16, "square") // F5
      playNote(ctx, 880, now + 0.12, 0.15, 0.2, "square")     // A5
      playNote(ctx, 1174.66, now + 0.18, 0.2, 0.15, "triangle") // D6
    } catch {
      // Audio not supported or blocked
    }
  }, [getAudioContext])

  const playStarEarnedSound = useCallback(() => {
    try {
      const ctx = getAudioContext()
      const now = ctx.currentTime
      // Bright "ding" with shimmer
      playNote(ctx, 1318.51, now, 0.25, 0.15, "sine")       // E6
      playNote(ctx, 1567.98, now + 0.05, 0.3, 0.12, "triangle") // G6
      playNote(ctx, 2093, now + 0.1, 0.35, 0.08, "sine")    // C7 shimmer
    } catch {
      // Audio not supported or blocked
    }
  }, [getAudioContext])

  const playCelebrationSound = useCallback(() => {
    try {
      const ctx = getAudioContext()
      const now = ctx.currentTime
      // Fanfare: C-E-G-C ascending with harmonics
      playNote(ctx, 523.25, now, 0.2, 0.2, "sine")          // C5
      playNote(ctx, 659.25, now + 0.12, 0.2, 0.18, "sine")  // E5
      playNote(ctx, 783.99, now + 0.24, 0.2, 0.18, "sine")  // G5
      playNote(ctx, 1046.5, now + 0.36, 0.35, 0.22, "sine") // C6
      // Harmony layer
      playNote(ctx, 783.99, now + 0.36, 0.35, 0.1, "triangle") // G5
      playNote(ctx, 1318.51, now + 0.42, 0.3, 0.08, "triangle") // E6 sparkle
    } catch {
      // Audio not supported or blocked
    }
  }, [getAudioContext])

  const playCountdownTick = useCallback(() => {
    try {
      const ctx = getAudioContext()
      const now = ctx.currentTime
      playNote(ctx, 660, now, 0.08, 0.12, "sine")
    } catch {
      // Audio not supported or blocked
    }
  }, [getAudioContext])

  const playCountdownGo = useCallback(() => {
    try {
      const ctx = getAudioContext()
      const now = ctx.currentTime
      playNote(ctx, 880, now, 0.15, 0.2, "sine")
      playNote(ctx, 1108, now + 0.06, 0.18, 0.15, "triangle")
    } catch {
      // Audio not supported or blocked
    }
  }, [getAudioContext])

  // ── Voice clip helper ──────────────────────────────────────────────
  const playClip = useCallback((src: string, options?: PlayClipOptions) => {
    try {
      const shouldInterrupt = options?.interrupt !== false
      if (shouldInterrupt && globalVoiceAudio) {
        globalVoiceAudio.pause()
        globalVoiceAudio.currentTime = 0
      }
      const audio = new Audio(src)
      audio.volume = options?.volume ?? VOICE_CLIP_VOLUME
      globalVoiceAudio = audio
      audio.play().catch(() => { /* blocked or not supported */ })
    } catch {
      // Audio not supported
    }
  }, [])

  const playVoiceClip = useCallback((src: string) => {
    playClip(src, { interrupt: true, volume: VOICE_CLIP_VOLUME })
  }, [playClip])

  const playCorrectVoice = useCallback(() => {
    playVoiceClip(pickRandom([VOICE_CLIPS.goodJob, VOICE_CLIPS.superBright]))
  }, [playVoiceClip])

  const playIncorrectVoice = useCallback(() => {
    playVoiceClip(pickRandom([VOICE_CLIPS.ohNo, VOICE_CLIPS.keepTrying]))
  }, [playVoiceClip])

  const playStreakVoice = useCallback(() => {
    playVoiceClip(VOICE_CLIPS.superBright)
  }, [playVoiceClip])

  const playCelebrationVoice = useCallback(() => {
    playVoiceClip(VOICE_CLIPS.youDidIt)
  }, [playVoiceClip])

  const playPlayAgainVoice = useCallback(() => {
    playVoiceClip(VOICE_CLIPS.letsPlayAgain)
  }, [playVoiceClip])

  const playHintVoice = useCallback(() => {
    playVoiceClip(VOICE_CLIPS.brightThinking)
  }, [playVoiceClip])

  // ── Background music ──────────────────────────────────────────────
  const startBackgroundMusic = useCallback(() => {
    try {
      if (!globalBgMusic) {
        const music = new Audio(BACKGROUND_MUSIC_SRC)
        music.loop = true
        globalBgMusic = music
      }
      const music = globalBgMusic
      music.volume = globalMusicVolume
      
      if (globalMusicEnabled && music.paused) {
        music.play().catch(() => { /* blocked or not supported */ })
      } else if (!globalMusicEnabled && !music.paused) {
        music.pause()
      }
    } catch {
      // Audio not supported
    }
  }, [])

  useEffect(() => {
     if (globalBgMusic) {
        globalBgMusic.volume = musicVolume
        if (musicEnabled && globalBgMusic.paused) {
            globalBgMusic.play().catch(() => {})
        } else if (!musicEnabled && !globalBgMusic.paused) {
            globalBgMusic.pause()
        }
     }
  }, [musicEnabled, musicVolume])

  const setMusicEnabled = useCallback((enabled: boolean) => {
     globalMusicEnabled = enabled
     if (typeof window !== "undefined") {
       localStorage.setItem(LOCAL_STORAGE_KEYS.musicEnabled, enabled ? "1" : "0")
     }
     settingsEventTarget.dispatchEvent(new Event("settings-change"))
  }, [])

  const setMusicVolume = useCallback((volume: number) => {
     globalMusicVolume = volume
     if (typeof window !== "undefined") {
       localStorage.setItem(LOCAL_STORAGE_KEYS.musicVolume, volume.toString())
     }
     settingsEventTarget.dispatchEvent(new Event("settings-change"))
  }, [])

  const stopBackgroundMusic = useCallback(() => {
    if (globalBgMusic) {
      globalBgMusic.pause()
      globalBgMusic.currentTime = 0
    }
  }, [])

  const pauseBackgroundMusic = useCallback(() => {
    if (globalBgMusic) {
      globalBgMusic.pause()
    }
  }, [])

  // Cleanup on unmount - actually we don't want to destroy the global player on component unmount
  useEffect(() => {
    return () => {
      // Optional: if we really want to stop music on total unmount
    }
  }, [])

  return {
    playSuccessSound,
    playErrorSound,
    playClickSound,
    playStreakSound,
    playStarEarnedSound,
    playCelebrationSound,
    playCountdownTick,
    playCountdownGo,
    playCorrectVoice,
    playIncorrectVoice,
    playStreakVoice,
    playCelebrationVoice,
    playPlayAgainVoice,
    playHintVoice,
    playClip,
    startBackgroundMusic,
    stopBackgroundMusic,
    pauseBackgroundMusic,
    musicEnabled,
    musicVolume,
    setMusicEnabled,
    setMusicVolume,
  }
}
