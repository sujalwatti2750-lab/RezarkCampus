import { Platform, type ViewStyle } from 'react-native';

// Gradient with a solid fallback colour, so a screen never renders blank.
export const gradient = (css: string, fallback: string): ViewStyle => ({
  backgroundColor: fallback,
  ...(Platform.OS === 'web'
    ? ({ backgroundImage: css } as object)
    : { experimental_backgroundImage: css }),
});

export const screenBackground = gradient(
  'linear-gradient(160deg, #E4ECFF 0%, #F3ECFF 38%, #E6F8F6 72%, #F6F8FF 100%)',
  '#EEF2FF'
);

export const heroGradient = gradient(
  'linear-gradient(135deg, #2B2F77 0%, #3451C6 55%, #0E8FA8 100%)',
  '#2B3F8F'
);

export const primaryGradient = gradient(
  'linear-gradient(120deg, #2F6BFF 0%, #7A4DFF 100%)',
  '#4A5CFF'
);

// Translucent surface with a light rim: a glass look without a native blur module.
export const glassSurface: ViewStyle = {
  backgroundColor: 'rgba(255,255,255,0.68)',
  borderWidth: 1,
  borderColor: 'rgba(255,255,255,0.95)',
  boxShadow: '0px 8px 24px rgba(58, 72, 140, 0.10)',
};
