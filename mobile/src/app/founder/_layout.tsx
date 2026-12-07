
import { Stack } from 'expo-router';

export default function FounderLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: '#F5F7FB',
        },
        animation: 'slide_from_right',
      }}
    />
  );
}
