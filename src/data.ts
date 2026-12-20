import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEY, State, fromJSON } from './core';

export * from './core';

export const load = async (): Promise<State> => fromJSON(await AsyncStorage.getItem(STORAGE_KEY).catch(() => null));
export const persist = (s: State) => AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(s));
