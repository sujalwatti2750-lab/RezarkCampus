
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const weeklyEarnings = [
  { day: 'Mon', amount: 450 },
  { day: 'Tue', amount: 700 },
  { day: 'Wed', amount: 300 },
  { day: 'Thu', amount: 850 },
  { day: 'Fri', amount: 550 },
  { day: 'Sat', amount: 950 },
  { day: 'Sun', amount: 400 },
];

const transactions = [
  {
    id: 'TXN-104',
    title: 'Electrical repair',
    date: '20 Nov 2026',
    amount: 350,
    status: 'Paid',
  },
  {
    id: 'TXN-103',
    title: 'Plumbing service',
    date: '19 Nov 2026',
    amount: 250,
    status: 'Paid',
  },
  {
    id: 'TXN-102',
    title: 'Room cleaning',
    date: '18 Nov 2026',
    amount: 200,
    status: 'Pending',
  },
  {
    id: 'TXN-101',
    title: 'Appliance repair',
    date: '17 Nov 2026',
    amount: 400,
    status: 'Paid',
  },
];

export default function ProfessionalEarningsScreen() {
  const [period, setPeriod] = useState('Week');

  const totalEarnings =
    period === 'Week' ? 4200 :
    period === 'Month' ? 18450 : 68450;

  const maxAmount = Math.max(
    ...weeklyEarnings.map((item) => item.amount)
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>REZARK PROFESSIONAL</Text>
            <Text style={styles.heading}>My earnings</Text>
            <Text style={styles.subtitle}>
              Track your income and payments.
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="wallet-outline" size={24} color="#2878E5" />
          </View>
        </View>

        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>TOTAL EARNINGS</Text>

          <Text style={styles.balanceAmount}>
            ₹{totalEarnings.toLocaleString('en-IN')}
          </Text>

          <View style={styles.balanceFooter}>
            <View style={styles.growthBadge}>
              <Ionicons name="trending-up" size={15} color="#FFFFFF" />
              <Text style={styles.growthText}>+12.5%</Text>
            </View>

            <Text style={styles.balanceCaption}>
              Compared to previous period
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.smallStatCard}>
            <View style={styles.smallStatIcon}>
              <Ionicons name="today-outline" size={20} color="#2878E5" />
            </View>
            <Text style={styles.smallStatValue}>₹850</Text>
            <Text style={styles.smallStatLabel}>Today&apos;s earnings</Text>
          </View>

          <View style={styles.smallStatCard}>
            <View style={[styles.smallStatIcon, { backgroundColor: '#E8F7ED' }]}>
              <Ionicons name="checkmark-circle-outline" size={20} color="#32945B" />
            </View>
            <Text style={styles.smallStatValue}>24</Text>
            <Text style={styles.smallStatLabel}>Completed jobs</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Earnings overview</Text>

          <View style={styles.periodSelector}>
            {['Week', 'Month', 'Year'].map((item) => (
              <TouchableOpacity
                key={item}
                onPress={() => setPeriod(item)}
                style={[
                  styles.periodButton,
                  period === item && styles.activePeriodButton,
                ]}
              >
                <Text
                  style={[
                    styles.periodText,
                    period === item && styles.activePeriodText,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.chartCard}>
          <Text style={styles.chartSubtitle}>Daily earnings · Sample data</Text>

          <View style={styles.chart}>
            {weeklyEarnings.map((item) => (
              <View style={styles.barColumn} key={item.day}>
                <Text style={styles.barValue}>₹{item.amount}</Text>

                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.bar,
                      { height: `${(item.amount / maxAmount) * 100}%` },
                    ]}
                  />
                </View>

                <Text style={styles.dayLabel}>{item.day}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent transactions</Text>

          <Text style={styles.transactionCount}>
            {transactions.length} records
          </Text>
        </View>

        {transactions.map((transaction) => (
          <View style={styles.transactionCard} key={transaction.id}>
            <View style={styles.transactionIcon}>
              <Ionicons
                name="construct-outline"
                size={21}
                color="#2878E5"
              />
            </View>

            <View style={styles.transactionInfo}>
              <Text style={styles.transactionTitle}>
                {transaction.title}
              </Text>
              <Text style={styles.transactionDate}>
                {transaction.date}
              </Text>
              <Text style={styles.transactionId}>
                {transaction.id}
              </Text>
            </View>

            <View style={styles.transactionRight}>
              <Text style={styles.transactionAmount}>
                +₹{transaction.amount}
              </Text>

              <Text
                style={[
                  styles.paymentStatus,
                  transaction.status === 'Paid'
                    ? styles.paidStatus
                    : styles.pendingStatus,
                ]}
              >
                {transaction.status}
              </Text>
            </View>
          </View>
        ))}

        <View style={styles.noticeCard}>
          <Ionicons
            name="information-circle-outline"
            size={20}
            color="#2878E5"
          />
          <Text style={styles.noticeText}>
            All earnings, growth percentages and transactions shown here
            are sample data. Real payment records will be connected later.
          </Text>
        </View>

        <Text style={styles.footer}>POWERED BY REZARK CAMPUS</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    paddingHorizontal: 21,
    paddingTop: 15,
    paddingBottom: 35,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  eyebrow: {
    color: '#2878E5',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.7,
    marginBottom: 7,
  },
  heading: {
    color: '#17253C',
    fontSize: 27,
    fontWeight: '800',
  },
  subtitle: {
    color: '#8995A6',
    fontSize: 11,
    marginTop: 6,
  },
  headerIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: '#EAF3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceCard: {
    backgroundColor: '#216BD0',
    borderRadius: 19,
    padding: 21,
  },
  balanceLabel: {
    color: '#D7E8FF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  balanceAmount: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    marginTop: 13,
  },
  balanceFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 16,
    flexWrap: 'wrap',
  },
  growthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4385DE',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    gap: 4,
  },
  growthText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  balanceCaption: {
    color: '#E0EDFF',
    fontSize: 10,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 15,
  },
  smallStatCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#EDF0F5',
    borderRadius: 15,
    padding: 14,
  },
  smallStatIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#EAF3FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  smallStatValue: {
    color: '#17253C',
    fontSize: 20,
    fontWeight: '800',
  },
  smallStatLabel: {
    color: '#8995A6',
    fontSize: 10,
    marginTop: 5,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 28,
    marginBottom: 14,
    gap: 8,
  },
  sectionTitle: {
    color: '#17253C',
    fontSize: 16,
    fontWeight: '800',
  },
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: '#F3F6FA',
    padding: 3,
    borderRadius: 9,
  },
  periodButton: {
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 7,
  },
  activePeriodButton: {
    backgroundColor: '#2878E5',
  },
  periodText: {
    color: '#718096',
    fontSize: 9,
    fontWeight: '700',
  },
  activePeriodText: {
    color: '#FFFFFF',
  },
  chartCard: {
    borderWidth: 1,
    borderColor: '#EDF0F5',
    borderRadius: 15,
    padding: 15,
  },
  chartSubtitle: {
    color: '#8995A6',
    fontSize: 10,
    marginBottom: 18,
  },
  chart: {
    height: 170,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 5,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barValue: {
    color: '#8995A6',
    fontSize: 8,
    marginBottom: 7,
  },
  barTrack: {
    width: '65%',
    height: 105,
    backgroundColor: '#F1F5FA',
    borderRadius: 7,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  bar: {
    width: '100%',
    backgroundColor: '#2878E5',
    borderRadius: 7,
  },
  dayLabel: {
    color: '#8995A6',
    fontSize: 9,
    marginTop: 8,
  },
  transactionCount: {
    color: '#8995A6',
    fontSize: 10,
  },
  transactionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EDF0F5',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    gap: 10,
  },
  transactionIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EAF3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  transactionInfo: {
    flex: 1,
  },
  transactionTitle: {
    color: '#26364F',
    fontSize: 12,
    fontWeight: '800',
  },
  transactionDate: {
    color: '#8995A6',
    fontSize: 9,
    marginTop: 4,
  },
  transactionId: {
    color: '#A0ABBA',
    fontSize: 8,
    marginTop: 4,
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    color: '#17253C',
    fontSize: 14,
    fontWeight: '800',
  },
  paymentStatus: {
    fontSize: 9,
    fontWeight: '800',
    marginTop: 6,
  },
  paidStatus: {
    color: '#32945B',
  },
  pendingStatus: {
    color: '#C47C16',
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#F5F8FC',
    padding: 13,
    borderRadius: 12,
    marginTop: 15,
  },
  noticeText: {
    flex: 1,
    color: '#66758A',
    fontSize: 11,
    lineHeight: 18,
  },
  footer: {
    color: '#A3ADBA',
    fontSize: 9,
    letterSpacing: 1.5,
    textAlign: 'center',
    marginTop: 27,
  },
});
