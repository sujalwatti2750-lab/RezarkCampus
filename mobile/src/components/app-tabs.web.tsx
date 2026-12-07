
import { Ionicons } from '@expo/vector-icons';
import {
  TabList,
  TabListProps,
  Tabs,
  TabSlot,
  TabTrigger,
  TabTriggerSlotProps,
} from 'expo-router/ui';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

function TabButton({
  children,
  isFocused,
  ...props
}: TabTriggerSlotProps) {
  // Remove ref to avoid the Pressable ref type conflict.
  const { ref, ...pressableProps } = props;

  const label = String(children);
  const iconName =
    label === 'Home'
      ? isFocused ? 'home' : 'home-outline'
      : label === 'Explore'
        ? isFocused ? 'compass' : 'compass-outline'
        : label === 'Requests'
          ? isFocused ? 'receipt' : 'receipt-outline'
          : isFocused ? 'person-circle' : 'person-circle-outline';

  return (
    <Pressable
      {...pressableProps}
      style={({ pressed }) => [
        styles.tabButton,
        isFocused && styles.activeTab,
        pressed && styles.pressed,
      ]}
    >
      <Ionicons
        name={iconName}
        size={21}
        color={isFocused ? '#1765CC' : '#929DAD'}
      />
      <Text style={[styles.tabLabel, isFocused && styles.activeLabel]}>
        {children}
      </Text>
    </Pressable>
  );
}

function CustomTabList(props: TabListProps) {
  return (
    <View {...props} style={styles.tabList}>
      {props.children}
    </View>
  );
}

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={styles.tabSlot} />

      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="home" href="/tabs" asChild>
            <TabButton>Home</TabButton>
          </TabTrigger>

          <TabTrigger name="explore" href="/tabs/explore" asChild>
            <TabButton>Explore</TabButton>
          </TabTrigger>

          <TabTrigger name="requests" href="/tabs/requests" asChild>
            <TabButton>Requests</TabButton>
          </TabTrigger>

          <TabTrigger name="profile" href="/tabs/profile" asChild>
            <TabButton>Profile</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabSlot: {
    flex: 1,
  },
  tabList: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    width: '94%',
    maxWidth: 520,
    minHeight: 72,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E8EDF4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    paddingVertical: 8,
    elevation: 8,
    shadowColor: '#17253C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  tabButton: {
    flex: 1,
    minHeight: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  activeTab: {
    backgroundColor: '#EAF2FF',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#929DAD',
  },
  activeLabel: {
    color: '#1765CC',
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.65,
  },
});
