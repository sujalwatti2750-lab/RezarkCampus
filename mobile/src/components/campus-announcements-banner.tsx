import {
  getActiveAnnouncements,
  type AnnouncementSeverity,
  type CampusAnnouncement,
} from '@/lib/governance';
import { formatTimestamp } from '@/lib/operations';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
} from 'react-native';
import { AppText as Text } from '@/components/ui/app-text';

function getSeverityPalette(severity: AnnouncementSeverity) {
  switch (severity) {
    case 'outage':
      return {
        bg: '#FEF2F2',
        border: '#FECACA',
        badgeBg: '#DC2626',
        titleColor: '#991B1B',
        bodyColor: '#7F1D1D',
        icon: 'warning-outline' as const,
        label: 'OUTAGE ALERT',
      };
    case 'warning':
      return {
        bg: '#FFFBEB',
        border: '#FDE68A',
        badgeBg: '#D97706',
        titleColor: '#92400E',
        bodyColor: '#78350F',
        icon: 'alert-circle-outline' as const,
        label: 'MAINTENANCE',
      };
    case 'info':
    default:
      return {
        bg: '#EFF6FF',
        border: '#BFDBFE',
        badgeBg: '#2563EB',
        titleColor: '#1E3A8A',
        bodyColor: '#1E40AF',
        icon: 'megaphone-outline' as const,
        label: 'CAMPUS NOTICE',
      };
  }
}

export default function CampusAnnouncementsBanner() {
  const [announcements, setAnnouncements] = useState<CampusAnnouncement[]>([]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const items = await getActiveAnnouncements();
      if (active) {
        setAnnouncements(items);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, []);

  if (announcements.length === 0) {
    return null;
  }

  return (
    <View style={styles.wrapper}>
      {announcements.slice(0, 2).map((item) => {
        const palette = getSeverityPalette(item.severity);

        return (
          <View
            key={item.id}
            style={[
              styles.card,
              { backgroundColor: palette.bg, borderColor: palette.border },
            ]}
          >
            <View style={styles.topRow}>
              <View
                style={[styles.badge, { backgroundColor: palette.badgeBg }]}
              >
                <Ionicons name={palette.icon} size={12} color="#FFFFFF" />
                <Text style={styles.badgeText}>{palette.label}</Text>
              </View>

              {item.affectedArea ? (
                <Text
                  style={[styles.areaText, { color: palette.bodyColor }]}
                  numberOfLines={1}
                >
                  {item.affectedArea}
                </Text>
              ) : null}
            </View>

            <Text style={[styles.title, { color: palette.titleColor }]}>
              {item.title}
            </Text>
            <Text style={[styles.body, { color: palette.bodyColor }]}>
              {item.body}
            </Text>

            {item.endsAt ? (
              <Text style={[styles.meta, { color: palette.bodyColor }]}>
                Expected till {formatTimestamp(item.endsAt)}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 10,
    marginBottom: 16,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  areaText: {
    fontSize: 10,
    fontWeight: '700',
    flexShrink: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
  },
  body: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  meta: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 8,
    opacity: 0.85,
  },
});