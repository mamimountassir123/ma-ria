import AsyncStorage from '@react-native-async-storage/async-storage';

/** Small persisted preferences (language, selected place, technique). Safe wrappers. */
export async function getPref<T>(key: string, fallback: T): Promise<T> {
  try {
    const v = await AsyncStorage.getItem(`bhar:${key}`);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}

export async function setPref<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(`bhar:${key}`, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}
