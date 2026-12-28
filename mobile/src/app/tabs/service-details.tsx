
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Touchable as TouchableOpacity } from '@/components/ui/touchable';
import { AppText as Text } from '@/components/ui/app-text';
import { screenBackground } from '@/components/ui/glass';
import { FadeIn } from '@/components/ui/fade-in';

const serviceInfo: Record<string, {
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  tint: string;
  examples: string[];
}> = {
  'Electrical repair': {
    description: 'Get assistance with electrical problems in your campus room or facility.',
    icon: 'flash-outline',
    color: '#FFF3DF',
    tint: '#C47C16',
    examples: ['Faulty switches', 'Lights not working', 'Power socket issues', 'Wiring problems'],
  },
  'Plumbing service': {
    description: 'Get help with water supply, leakage and drainage problems.',
    icon: 'water-outline',
    color: '#E6F3FF',
    tint: '#2878C7',
    examples: ['Leaking taps', 'Blocked drains', 'Pipe leakage', 'Water supply issues'],
  },
  'Room cleaning': {
    description: 'Request cleaning assistance for your room and campus facilities.',
    icon: 'sparkles-outline',
    color: '#E8F7ED',
    tint: '#32945B',
    examples: ['Room cleaning', 'Floor cleaning', 'Washroom cleaning', 'Common-area cleaning'],
  },
  'Appliance repair': {
    description: 'Get help with malfunctioning appliances and campus equipment.',
    icon: 'desktop-outline',
    color: '#F0EAFF',
    tint: '#8056C9',
    examples: ['Fan repair', 'Cooler issues', 'Appliance inspection', 'Electrical equipment'],
  },
  'Carpentry work': {
    description: 'Get assistance with furniture, fittings and basic carpentry.',
    icon: 'hammer-outline',
    color: '#FCEBE5',
    tint: '#B75D3A',
    examples: ['Door repairs', 'Furniture repair', 'Loose fittings', 'Drawer problems'],
  },
  'Other assistance': {
    description: 'Tell us about any other maintenance or campus service requirement.',
    icon: 'construct-outline',
    color: '#E9EFF8',
    tint: '#526B91',
    examples: ['General maintenance', 'Installation help', 'Inspection', 'Other campus issues'],
  },
};

export default function ServiceDetailsScreen() {
  const { service } = useLocalSearchParams<{ service?: string }>();

  const selectedService = service || 'Other assistance';
  const details = serviceInfo[selectedService] || serviceInfo['Other assistance'];

  const startRequest = () => {
    router.push({
      pathname: '/tabs/create-request',
      params: { service: selectedService },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={21} color="#24354E" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Service details</Text>
        <View style={{ width: 42 }} />
      </View>

      <FadeIn style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <View style={[styles.heroIcon, { backgroundColor: details.color }]}>
          <Ionicons name={details.icon} size={42} color={details.tint} />
        </View>

        <Text style={styles.eyebrow}>CAMPUS SERVICE</Text>
        <Text style={styles.heading}>{selectedService}</Text>
        <Text style={styles.description}>{details.description}</Text>

        <View style={styles.priceCard}>
          <View style={styles.priceIcon}>
            <Ionicons name="receipt-outline" size={22} color="#2878E5" />
          </View>
          <View style={styles.priceInfo}>
            <Text style={styles.priceTitle}>Transparent pricing</Text>
            <Text style={styles.priceDescription}>
              The campus admin reviews your request and confirms the price before work begins.
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>What we can help with</Text>

        <View style={styles.examplesCard}>
          {details.examples.map((item, index) => (
            <View key={item} style={styles.exampleRow}>
              <Ionicons name="checkmark-circle" size={19} color="#32945B" />
              <Text style={styles.exampleText}>{item}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>How it works</Text>

        <View style={styles.stepsCard}>
          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Submit your request</Text>
              <Text style={styles.stepDescription}>Describe the problem and share its location.</Text>
            </View>
          </View>

          <View style={styles.stepLine} />

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Admin reviews and quotes</Text>
              <Text style={styles.stepDescription}>Your request is checked and a price is proposed.</Text>
            </View>
          </View>

          <View style={styles.stepLine} />

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Professional gets assigned</Text>
              <Text style={styles.stepDescription}>Work begins after you approve the quoted price.</Text>
            </View>
          </View>
        </View>

        <View style={styles.notice}>
          <Ionicons name="information-circle-outline" size={19} color="#3476C8" />
          <Text style={styles.noticeText}>
            No payment or service charge is confirmed at this stage. You&apos;ll review the proposed price first.
          </Text>
        </View>
      </ScrollView>
      </FadeIn>

      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.primaryButton} onPress={startRequest}>
          <Text style={styles.primaryButtonText}>Request this service</Text>
          <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    ...screenBackground,
  },
  topBar: {
    height: 55,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#F2F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#24354E',
  },
  container: {
    paddingHorizontal: 22,
    paddingTop: 23,
    paddingBottom: 25,
  },
  heroIcon: {
    width: 78,
    height: 78,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 23,
  },
  eyebrow: {
    color: '#2878E5',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
  },
  heading: {
    color: '#17253C',
    fontSize: 28,
    fontWeight: '800',
    marginTop: 9,
  },
  description: {
    color: '#8290A2',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 9,
  },
  priceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F6FF',
    borderRadius: 16,
    padding: 15,
    marginTop: 24,
    gap: 12,
  },
  priceIcon: {
    width: 42,
    height: 42,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceInfo: {
    flex: 1,
  },
  priceTitle: {
    color: '#254C80',
    fontSize: 12,
    fontWeight: '800',
  },
  priceDescription: {
    color: '#6E85A5',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },
  sectionTitle: {
    color: '#1D2C43',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 29,
    marginBottom: 13,
  },
  examplesCard: {
    borderWidth: 1,
    borderColor: '#EDF0F5',
    borderRadius: 16,
    padding: 16,
    gap: 16,
  },
  exampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  exampleText: {
    color: '#526178',
    fontSize: 12,
    fontWeight: '600',
  },
  stepsCard: {
    borderWidth: 1,
    borderColor: '#EDF0F5',
    borderRadius: 16,
    padding: 16,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  stepNumber: {
    width: 31,
    height: 31,
    borderRadius: 10,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    color: '#2878E5',
    fontSize: 12,
    fontWeight: '800',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    color: '#293951',
    fontSize: 12,
    fontWeight: '800',
  },
  stepDescription: {
    color: '#8995A6',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 4,
  },
  stepLine: {
    width: 1,
    height: 20,
    backgroundColor: '#DCE5F0',
    marginLeft: 15,
    marginVertical: 5,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    backgroundColor: '#F3F7FD',
    padding: 14,
    borderRadius: 13,
    marginTop: 22,
  },
  noticeText: {
    flex: 1,
    color: '#647A99',
    fontSize: 10,
    lineHeight: 16,
  },
  bottomBar: {
    paddingHorizontal: 21,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EEF1F5',
  },
  primaryButton: {
    minHeight: 53,
    backgroundColor: '#216BD0',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
