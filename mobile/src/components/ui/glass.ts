import { Platform, type ViewStyle } from 'react-native';

export const gradient = (css: string, fallback: string): ViewStyle => ({
  backgroundColor: fallback,
  ...(Platform.OS === 'web'
    ? ({ backgroundImage: css } as object)
    : { experimental_backgroundImage: css }),
});

export const screenBackground = gradient(
  'linear-gradient(180deg, #F8F7FC 0%, #F6F6F9 48%, #F4F5F8 100%)',
  '#F6F6F9'
);

export const heroGradient = gradient(
  'linear-gradient(135deg, #111216 0%, #1F222B 100%)',
  '#111216'
);

export const primaryGradient = gradient(
  'linear-gradient(120deg, #111216 0%, #262933 100%)',
  '#111216'
);

export const glassSurface: ViewStyle = {
  backgroundColor: '#FFFFFF',
  borderWidth: 1,
  borderColor: '#EBECEF',
  boxShadow: '0px 6px 20px rgba(17, 18, 22, 0.04)',
};