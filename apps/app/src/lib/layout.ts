import { useWindowDimensions, Platform } from 'react-native';

export function useIsWide(threshold: number = 900) {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= threshold;
}

export const BRAND = '#ef4444';

