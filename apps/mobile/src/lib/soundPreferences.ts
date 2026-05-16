import * as SecureStore from "expo-secure-store";

const SOUND_EFFECTS_ENABLED_STORAGE_KEY = "mobile:sfxEnabled";
const MUSIC_ENABLED_STORAGE_KEY = "mobile:musicEnabled";
const MUSIC_VOLUME_STORAGE_KEY = "mobile:musicVolume";
const ENABLED_VALUE = "1";
const DISABLED_VALUE = "0";
const DEFAULT_ENABLED = true;
const DEFAULT_MUSIC_VOLUME = 0.3;

let soundEffectsEnabled = DEFAULT_ENABLED;
let sfxHasLoaded = false;
let sfxLoadPromise: Promise<boolean> | null = null;
let sfxMutationVersion = 0;
const sfxListeners = new Set<(enabled: boolean) => void>();

let musicEnabled = DEFAULT_ENABLED;
let musicHasLoaded = false;
let musicLoadPromise: Promise<boolean> | null = null;
let musicMutationVersion = 0;
const musicListeners = new Set<(enabled: boolean) => void>();

let musicVolume = DEFAULT_MUSIC_VOLUME;
let volumeHasLoaded = false;
let volumeLoadPromise: Promise<number> | null = null;
let volumeMutationVersion = 0;
const volumeListeners = new Set<(volume: number) => void>();

function warnPreferenceFailure(error: unknown) {
  if (process.env.NODE_ENV !== "production") {
    console.warn("sound preference unavailable", error);
  }
}

// SFX Logic
function notifySfx(enabled: boolean) {
  sfxListeners.forEach((listener) => {
    listener(enabled);
  });
}

function applySfxEnabled(enabled: boolean) {
  const hasChanged = !sfxHasLoaded || soundEffectsEnabled !== enabled;
  soundEffectsEnabled = enabled;
  sfxHasLoaded = true;
  if (hasChanged) {
    notifySfx(enabled);
  }
}

export async function loadSoundEffectsEnabled(): Promise<boolean> {
  if (sfxHasLoaded) {
    return soundEffectsEnabled;
  }

  if (!sfxLoadPromise) {
    const loadVersion = sfxMutationVersion;
    sfxLoadPromise = SecureStore.getItemAsync(SOUND_EFFECTS_ENABLED_STORAGE_KEY)
      .then((storedValue) => {
        if (loadVersion !== sfxMutationVersion && sfxHasLoaded) {
          return soundEffectsEnabled;
        }

        const enabled =
          storedValue === null
            ? DEFAULT_ENABLED
            : storedValue !== DISABLED_VALUE;

        applySfxEnabled(enabled);
        return enabled;
      })
      .catch((error) => {
        warnPreferenceFailure(error);
        applySfxEnabled(DEFAULT_ENABLED);
        return DEFAULT_ENABLED;
      })
      .finally(() => {
        sfxLoadPromise = null;
      });
  }

  return sfxLoadPromise;
}

export function isSoundEffectsEnabledSync(): boolean {
  return soundEffectsEnabled;
}

export async function setSoundEffectsEnabled(enabled: boolean): Promise<void> {
  sfxMutationVersion += 1;
  applySfxEnabled(enabled);

  try {
    await SecureStore.setItemAsync(
      SOUND_EFFECTS_ENABLED_STORAGE_KEY,
      enabled ? ENABLED_VALUE : DISABLED_VALUE
    );
  } catch (error) {
    warnPreferenceFailure(error);
  }
}

export function subscribeSoundEffectsEnabled(listener: (enabled: boolean) => void): () => void {
  sfxListeners.add(listener);
  return () => {
    sfxListeners.delete(listener);
  };
}

// Music Logic
function notifyMusic(enabled: boolean) {
  musicListeners.forEach((listener) => {
    listener(enabled);
  });
}

function applyMusicEnabled(enabled: boolean) {
  const hasChanged = !musicHasLoaded || musicEnabled !== enabled;
  musicEnabled = enabled;
  musicHasLoaded = true;
  if (hasChanged) {
    notifyMusic(enabled);
  }
}

export async function loadMusicEnabled(): Promise<boolean> {
  if (musicHasLoaded) {
    return musicEnabled;
  }

  if (!musicLoadPromise) {
    const loadVersion = musicMutationVersion;
    musicLoadPromise = SecureStore.getItemAsync(MUSIC_ENABLED_STORAGE_KEY)
      .then((storedValue) => {
        if (loadVersion !== musicMutationVersion && musicHasLoaded) {
          return musicEnabled;
        }

        const enabled =
          storedValue === null
            ? DEFAULT_ENABLED
            : storedValue !== DISABLED_VALUE;

        applyMusicEnabled(enabled);
        return enabled;
      })
      .catch((error) => {
        warnPreferenceFailure(error);
        applyMusicEnabled(DEFAULT_ENABLED);
        return DEFAULT_ENABLED;
      })
      .finally(() => {
        musicLoadPromise = null;
      });
  }

  return musicLoadPromise;
}

export function isMusicEnabledSync(): boolean {
  return musicEnabled;
}

export async function setMusicEnabled(enabled: boolean): Promise<void> {
  musicMutationVersion += 1;
  applyMusicEnabled(enabled);

  try {
    await SecureStore.setItemAsync(
      MUSIC_ENABLED_STORAGE_KEY,
      enabled ? ENABLED_VALUE : DISABLED_VALUE
    );
  } catch (error) {
    warnPreferenceFailure(error);
  }
}

export function subscribeMusicEnabled(listener: (enabled: boolean) => void): () => void {
  musicListeners.add(listener);
  return () => {
    musicListeners.delete(listener);
  };
}

// Volume Logic
function notifyVolume(volume: number) {
  volumeListeners.forEach((listener) => {
    listener(volume);
  });
}

function applyMusicVolume(volume: number) {
  const hasChanged = !volumeHasLoaded || musicVolume !== volume;
  musicVolume = volume;
  volumeHasLoaded = true;
  if (hasChanged) {
    notifyVolume(volume);
  }
}

export async function loadMusicVolume(): Promise<number> {
  if (volumeHasLoaded) {
    return musicVolume;
  }

  if (!volumeLoadPromise) {
    const loadVersion = volumeMutationVersion;
    volumeLoadPromise = SecureStore.getItemAsync(MUSIC_VOLUME_STORAGE_KEY)
      .then((storedValue) => {
        if (loadVersion !== volumeMutationVersion && volumeHasLoaded) {
          return musicVolume;
        }

        const volume =
          storedValue === null
            ? DEFAULT_MUSIC_VOLUME
            : parseFloat(storedValue);

        const safeVolume = isNaN(volume) ? DEFAULT_MUSIC_VOLUME : Math.max(0, Math.min(1, volume));
        
        applyMusicVolume(safeVolume);
        return safeVolume;
      })
      .catch((error) => {
        warnPreferenceFailure(error);
        applyMusicVolume(DEFAULT_MUSIC_VOLUME);
        return DEFAULT_MUSIC_VOLUME;
      })
      .finally(() => {
        volumeLoadPromise = null;
      });
  }

  return volumeLoadPromise;
}

export function isMusicVolumeSync(): number {
  return musicVolume;
}

export async function setMusicVolume(volume: number): Promise<void> {
  volumeMutationVersion += 1;
  const safeVolume = Math.max(0, Math.min(1, volume));
  applyMusicVolume(safeVolume);

  try {
    await SecureStore.setItemAsync(
      MUSIC_VOLUME_STORAGE_KEY,
      safeVolume.toString()
    );
  } catch (error) {
    warnPreferenceFailure(error);
  }
}

export function subscribeMusicVolume(listener: (volume: number) => void): () => void {
  volumeListeners.add(listener);
  return () => {
    volumeListeners.delete(listener);
  };
}

