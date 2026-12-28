import { Text, type TextProps } from 'react-native';

// Caps phone font scaling so large system fonts cannot push text over other content.
export function AppText({ maxFontSizeMultiplier = 1.2, ...props }: TextProps) {
  return <Text maxFontSizeMultiplier={maxFontSizeMultiplier} {...props} />;
}
