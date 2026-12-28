import { AURA } from '@/theme/aura';
import { Ionicons } from '@expo/vector-icons';
import {
  TabList,
  Tabs,
  TabSlot,
  TabTrigger,
  TabTriggerSlotProps,
} from 'expo-router/ui';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type TabButtonProps = TabTriggerSlotProps & {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
};

function TabButton({
  isFocused,
  onPress,
  onLongPress,
  label,
  icon,
  activeIcon,
}: TabButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={label}
      style={styles.tabButton}
    >
      <View
        style={[
          styles.iconContainer,
          isFocused && styles.iconContainerActive,
        ]}
      >
        <Ionicons
          name={isFocused ? activeIcon : icon}
          size={22}
          color={isFocused ? AURA.inkOnDark : AURA.inkMuted}
        />
      </View>

      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={1.1}
        style={[styles.label, isFocused && styles.activeLabel]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function AppTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs>
      <TabSlot style={styles.screen} />

      <TabList
        style={[
          styles.tabBar,
          { paddingBottom: Math.max(insets.bottom, 10) },
        ]}
      >
        <TabTrigger name="index" href="/tabs" asChild>
          <TabButton label="Home" icon="home-outline" activeIcon="home" />
        </TabTrigger>

        <TabTrigger name="explore" href="/tabs/explore" asChild>
          <TabButton
            label="Explore"
            icon="compass-outline"
            activeIcon="compass"
          />
        </TabTrigger>

        <TabTrigger name="food" href="/tabs/food" asChild>
          <TabButton
            label="Food"
            icon="restaurant-outline"
            activeIcon="restaurant"
          />
        </TabTrigger>

        <TabTrigger name="requests" href="/tabs/requests" asChild>
          <TabButton
            label="Requests"
            icon="receipt-outline"
            activeIcon="receipt"
          />
        </TabTrigger>

        <TabTrigger name="profile" href="/tabs/profile" asChild>
          <TabButton
            label="Profile"
            icon="person-outline"
            activeIcon="person"
          />
        </TabTrigger>

        {/* Hidden routes inside /tabs */}
        <TabTrigger name="service-details" href="/tabs/service-details" />
        <TabTrigger name="create-request" href="/tabs/create-request" />
        <TabTrigger name="request-details" href="/tabs/request-details" />
        <TabTrigger name="shared-issues" href="/tabs/shared-issues" />
        <TabTrigger name="hostel-lifecycle" href="/tabs/hostel-lifecycle" />
        <TabTrigger name="campus-hub" href="/tabs/campus-hub" />
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AURA.bg,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: AURA.surface,
    borderTopWidth: 1,
    borderTopColor: AURA.border,
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
    gap: 4,
  },
  iconContainer: {
    width: 52,
    height: 32,
    borderRadius: AURA.radiusPill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainerActive: {
    backgroundColor: AURA.ink,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: AURA.inkMuted,
  },
  activeLabel: {
    color: AURA.ink,
    fontWeight: '700',
  },
});