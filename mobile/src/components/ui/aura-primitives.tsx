import { AURA } from '@/theme/aura';
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

export function AuraGlowBackdrop({
  variant = 'lavenderPeach',
}: {
  variant?: 'lavenderPeach' | 'mintLavender' | 'rosePeach';
}) {
  const leftColor =
    variant === 'mintLavender'
      ? AURA.auraMint
      : variant === 'rosePeach'
        ? AURA.auraPink
        : AURA.auraLavender;
  const rightColor =
    variant === 'mintLavender' ? AURA.auraLavender : AURA.auraPeach;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.orbLeft, { backgroundColor: leftColor }]} />
      <View style={[styles.orbCenter, { backgroundColor: AURA.auraPink }]} />
      <View style={[styles.orbRight, { backgroundColor: rightColor }]} />
    </View>
  );
}

export function AuraHeroCard({
  children,
  style,
  variant = 'lavenderPeach',
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: 'lavenderPeach' | 'mintLavender' | 'rosePeach';
}) {
  return (
    <View style={[styles.heroCard, style]}>
      <AuraGlowBackdrop variant={variant} />
      <View style={styles.heroInner}>{children}</View>
    </View>
  );
}

export function AuraTickProgress({
  percent,
  totalTicks = 24,
}: {
  percent: number;
  totalTicks?: number;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const activeTicks = Math.round((clamped / 100) * totalTicks);

  return (
    <View style={styles.tickRow}>
      {Array.from({ length: totalTicks }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.tick,
            idx < activeTicks ? styles.tickActive : styles.tickIdle,
          ]}
        />
      ))}
    </View>
  );
}

export function AuraActionRow({
  label,
  value,
  badge,
  icon,
  accentColor = AURA.ink,
  onPress,
}: {
  label: string;
  value: string;
  badge?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  accentColor?: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.actionRow}
      activeOpacity={0.78}
      onPress={onPress}
    >
      {icon ? (
        <View style={styles.rowIconWrap}>
          <Ionicons name={icon} size={18} color={accentColor} />
        </View>
      ) : null}
      <View style={styles.rowTextCol}>
        <Text style={styles.rowLabel} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.rowValue} numberOfLines={1}>
          {value}
        </Text>
      </View>
      {badge ? (
        <View style={styles.rowBadge}>
          <Text style={styles.rowBadgeText}>{badge}</Text>
        </View>
      ) : null}
      <Ionicons name="arrow-forward" size={17} color={AURA.inkMuted} />
    </TouchableOpacity>
  );
}

export function AuraInkButton({
  title,
  icon,
  onPress,
  disabled = false,
  style,
}: {
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <TouchableOpacity
      style={[styles.inkButton, disabled && styles.disabled, style]}
      activeOpacity={0.85}
      disabled={disabled}
      onPress={onPress}
    >
      {icon ? (
        <Ionicons name={icon} size={18} color={AURA.inkOnDark} />
      ) : null}
      <Text style={styles.inkButtonText}>{title}</Text>
    </TouchableOpacity>
  );
}

export function AuraBentoTile({
  label,
  value,
  sublabel,
  icon,
  highlight = false,
  onPress,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  highlight?: boolean;
  onPress?: () => void;
}) {
  const content = (
    <View style={[styles.bentoTile, highlight && styles.bentoHighlight]}>
      {highlight ? <AuraGlowBackdrop variant="lavenderPeach" /> : null}
      <View style={styles.bentoTop}>
        <Text style={styles.bentoLabel} numberOfLines={1}>
          {label}
        </Text>
        {icon ? <Ionicons name={icon} size={17} color={AURA.ink} /> : null}
      </View>
      <Text style={styles.bentoValue} numberOfLines={1}>
        {value}
      </Text>
      {sublabel ? (
        <Text style={styles.bentoSublabel} numberOfLines={1}>
          {sublabel}
        </Text>
      ) : null}
    </View>
  );

  if (!onPress) return content;

  return (
    <TouchableOpacity
      style={styles.bentoWrap}
      activeOpacity={0.8}
      onPress={onPress}
    >
      {content}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: AURA.surface,
    borderRadius: AURA.radiusCard,
    borderWidth: 1,
    borderColor: AURA.border,
    overflow: 'hidden',
  },
  heroInner: {
    padding: 20,
  },
  orbLeft: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    left: -55,
    bottom: -90,
    opacity: 0.55,
  },
  orbCenter: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    left: '28%',
    bottom: -105,
    opacity: 0.48,
  },
  orbRight: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    right: -55,
    bottom: -85,
    opacity: 0.58,
  },
  tickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 3,
    marginTop: 12,
  },
  tick: {
    flex: 1,
    height: 16,
    borderRadius: 99,
  },
  tickActive: {
    backgroundColor: AURA.ink,
  },
  tickIdle: {
    backgroundColor: 'rgba(17, 18, 22, 0.14)',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: AURA.surface,
    borderRadius: AURA.radiusRow,
    borderWidth: 1,
    borderColor: AURA.border,
    paddingHorizontal: 16,
    paddingVertical: 15,
    minHeight: 68,
  },
  rowIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: AURA.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextCol: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: AURA.inkMuted,
  },
  rowValue: {
    fontSize: 16,
    fontWeight: '700',
    color: AURA.ink,
  },
  rowBadge: {
    backgroundColor: AURA.surfaceMuted,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  rowBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: AURA.ink,
  },
  inkButton: {
    minHeight: 54,
    borderRadius: AURA.radiusPill,
    backgroundColor: AURA.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  inkButtonText: {
    color: AURA.inkOnDark,
    fontSize: 15,
    fontWeight: '700',
  },
  bentoWrap: {
    flex: 1,
  },
  bentoTile: {
    flex: 1,
    backgroundColor: AURA.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: AURA.border,
    padding: 16,
    minHeight: 118,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  bentoHighlight: {
    borderColor: '#E5DCFA',
  },
  bentoTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bentoLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: AURA.inkSecondary,
  },
  bentoValue: {
    fontSize: 28,
    fontWeight: '700',
    color: AURA.ink,
    letterSpacing: -0.6,
    marginTop: 10,
  },
  bentoSublabel: {
    fontSize: 11,
    fontWeight: '500',
    color: AURA.inkMuted,
    marginTop: 4,
  },
  disabled: {
    opacity: 0.55,
  },
});