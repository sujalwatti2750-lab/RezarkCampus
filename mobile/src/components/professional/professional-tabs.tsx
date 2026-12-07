
import { Ionicons } from '@expo/vector-icons';
import { usePathname } from 'expo-router';
import {
    TabList,
    Tabs,
    TabSlot,
    TabTrigger,
} from 'expo-router/ui';
import {
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ProfessionalTabs() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const tabItems = [
    {
      name: 'home',
      label: 'Home',
      href: '/professional',
      icon: 'home-outline' as const,
    },
    {
      name: 'jobs',
      label: 'Jobs',
      href: '/professional/jobs',
      icon: 'briefcase-outline' as const,
    },
    {
      name: 'active',
      label: 'Active Jobs',
      href: '/professional/active-jobs',
      icon: 'clipboard-outline' as const,
    },
    {
      name: 'profile',
      label: 'Profile',
      href: '/professional/profile',
      icon: 'person-outline' as const,
    },
  ];

  return (
    <Tabs>
      <View style={styles.content}>
        <TabSlot />
      </View>

      <TabList
        style={[
          styles.tabBar,
          {
            height: 66 + insets.bottom,
            paddingBottom: Math.max(insets.bottom, 8),
          },
        ]}
      >
        {tabItems.map((item) => {
          const active =
            item.href === '/professional'
              ? pathname === '/professional'
              : pathname.startsWith(item.href);

          return (
            <TabTrigger
              key={item.name}
              name={item.name}
              href={item.href as any}
              asChild
            >
              <Pressable
                style={styles.tabItem}
                android_ripple={{ color: '#EAF2FF' }}
              >
                <Ionicons
                  name={item.icon}
                  size={21}
                  color={active ? '#2878E5' : '#8995A6'}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    active && styles.activeLabel,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            </TabTrigger>
          );
        })}
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    backgroundColor: '#F7F9FC',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EDF0F5',
    paddingTop: 7,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabLabel: {
    fontSize: 9,
    color: '#8995A6',
    fontWeight: '600',
  },
  activeLabel: {
    color: '#2878E5',
    fontWeight: '800',
  },
});
