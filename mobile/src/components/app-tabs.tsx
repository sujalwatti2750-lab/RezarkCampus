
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
      <View style={[styles.iconContainer, isFocused && styles.activeIconContainer]}>
        <Ionicons
          name={isFocused ? activeIcon : icon}
          size={25}
          color={isFocused ? '#1765CC' : '#7D899B'}
        />
      </View>

      <Text style={[styles.label, isFocused && styles.activeLabel]}>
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
          <TabButton label="Explore" icon="compass-outline" activeIcon="compass" />
        </TabTrigger>

        <TabTrigger name="food" href="/tabs/food" asChild>
          <TabButton
            label="Food"
            icon="restaurant-outline"
            activeIcon="restaurant"
          />
        </TabTrigger>

        <TabTrigger name="requests" href="/tabs/requests" asChild>
          <TabButton label="Requests" icon="receipt-outline" activeIcon="receipt" />
        </TabTrigger>

        <TabTrigger name="profile" href="/tabs/profile" asChild>
          <TabButton
            label="Profile"
            icon="person-circle-outline"
            activeIcon="person-circle"
          />
        </TabTrigger>

        {/* Register additional screens without visible tab buttons */}
        <TabTrigger name="service-details" href="/tabs/service-details" />
        <TabTrigger name="create-request" href="/tabs/create-request" />
        <TabTrigger name="request-details" href="/tabs/request-details" />
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EDF0F5',
    paddingTop: 9,
    paddingHorizontal: 8,
    elevation: 12,
    shadowColor: '#17253C',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 59,
    gap: 3,
  },
  iconContainer: {
    width: 58,
    height: 34,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeIconContainer: {
    backgroundColor: '#DCEBFF',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8995A6',
  },
  activeLabel: {
    color: '#1765CC',
    fontWeight: '800',
  },
});
