
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Touchable as TouchableOpacity } from '@/components/ui/touchable';
import { AppText as Text } from '@/components/ui/app-text';
import { glassSurface, heroGradient, screenBackground } from '@/components/ui/glass';
import { FadeIn } from '@/components/ui/fade-in';

const categories = [
  { id: 'all', name: 'All', icon: 'grid-outline' as const, color: '#315FC4', bg: '#EAF1FF' },
  { id: 'electrical', name: 'Electrical', icon: 'flash-outline' as const, color: '#C17A19', bg: '#FFF0D9' },
  { id: 'plumbing', name: 'Plumbing', icon: 'water-outline' as const, color: '#2878C7', bg: '#E5F0FF' },
  { id: 'cleaning', name: 'Cleaning', icon: 'sparkles-outline' as const, color: '#32945B', bg: '#E8F7ED' },
  { id: 'appliances', name: 'Appliances', icon: 'desktop-outline' as const, color: '#8056C9', bg: '#F0EAFF' },
  { id: 'carpentry', name: 'Carpentry', icon: 'hammer-outline' as const, color: '#B75D3A', bg: '#FCEBE5' },
  { id: 'other', name: 'Other', icon: 'construct-outline' as const, color: '#526B91', bg: '#E9EFF8' },
];

const services = [
  {
    id: '1',
    name: 'Electrical repair',
    category: 'electrical',
    description: 'Switches, lights, wiring and power issues',
    icon: 'flash-outline' as const,
    color: '#FFF0D9',
    tint: '#C17A19',
    popular: true,
  },
  {
    id: '2',
    name: 'Plumbing service',
    category: 'plumbing',
    description: 'Leaks, taps, pipes and drainage',
    icon: 'water-outline' as const,
    color: '#E5F0FF',
    tint: '#2878C7',
    popular: true,
  },
  {
    id: '3',
    name: 'Room cleaning',
    category: 'cleaning',
    description: 'Room and common-area cleaning',
    icon: 'sparkles-outline' as const,
    color: '#E8F7ED',
    tint: '#32945B',
    popular: false,
  },
  {
    id: '4',
    name: 'Appliance repair',
    category: 'appliances',
    description: 'Fans, coolers and other appliances',
    icon: 'desktop-outline' as const,
    color: '#F0EAFF',
    tint: '#8056C9',
    popular: true,
  },
  {
    id: '5',
    name: 'Carpentry work',
    category: 'carpentry',
    description: 'Furniture, doors and fittings',
    icon: 'hammer-outline' as const,
    color: '#FCEBE5',
    tint: '#B75D3A',
    popular: false,
  },
  {
    id: '6',
    name: 'Other assistance',
    category: 'other',
    description: 'Tell us what you need help with',
    icon: 'construct-outline' as const,
    color: '#E9EFF8',
    tint: '#526B91',
    popular: false,
  },
];

export default function ExploreScreen() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const matchesCategory =
        selectedCategory === 'all' ||
        service.category === selectedCategory;

      const matchesSearch =
        service.name.toLowerCase().includes(search.toLowerCase()) ||
        service.description.toLowerCase().includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [search, selectedCategory]);

  const openService = (serviceName: string) => {
    router.push({
      pathname: '/tabs/service-details',
      params: { service: serviceName },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <FadeIn style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.brandIcon}>
              <Ionicons name="layers" size={20} color="#FFFFFF" />
            </View>
            <View>
              <Text style={styles.brand}>REZARK</Text>
              <Text style={styles.brandSub}>CAMPUS</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.requestButton}
            onPress={() => router.push('/tabs/requests')}
          >
            <Ionicons name="clipboard-outline" size={21} color="#203B67" />
          </TouchableOpacity>
        </View>

        {/* PAGE INTRO */}
        <View style={styles.intro}>
          <Text style={styles.eyebrow}>CAMPUS SERVICES</Text>
          <Text style={styles.heading}>Explore services</Text>
          <Text style={styles.subtitle}>
            Find the right support for your campus needs.
          </Text>
        </View>

        {/* SEARCH */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={21} color="#8492A6" />
          <TextInput
            style={styles.searchInput}
            placeholder="What do you need help with?"
            placeholderTextColor="#9AA5B3"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={19} color="#8492A6" />
            </TouchableOpacity>
          )}
        </View>

        {/* CATEGORY SHORTCUTS */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Browse categories</Text>
            <Text style={styles.sectionSubtitle}>Find services by type.</Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {categories.map((category) => {
            const active = selectedCategory === category.id;

            return (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryItem,
                  active && styles.categoryItemActive,
                ]}
                onPress={() => setSelectedCategory(category.id)}
                activeOpacity={0.75}
              >
                <View
                  style={[
                    styles.categoryIcon,
                    { backgroundColor: active ? '#FFFFFF' : category.bg },
                  ]}
                >
                  <Ionicons
                    name={category.icon}
                    size={22}
                    color={active ? '#315FC4' : category.color}
                  />
                </View>
                <Text
                  style={[
                    styles.categoryName,
                    active && styles.categoryNameActive,
                  ]}
                >
                  {category.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* FEATURED BANNER */}
        <View style={styles.featuredBanner}>
          <View style={styles.featuredCopy}>
            <View style={styles.featuredLabel}>
              <View style={styles.featuredDot} />
              <Text style={styles.featuredEyebrow}>CAMPUS SUPPORT</Text>
            </View>

            <Text style={styles.featuredTitle}>
              A little help.{'\n'}A better campus.
            </Text>

            <Text style={styles.featuredSubtitle}>
              Find the support you need, when you need it.
            </Text>
          </View>

          <View style={styles.featuredArtwork}>
            <View style={styles.artworkCircle}>
              <Ionicons name="home-outline" size={43} color="#FFFFFF" />
            </View>
            <View style={styles.artworkBadge}>
              <Ionicons name="checkmark" size={14} color="#FFFFFF" />
            </View>
          </View>
        </View>

        {/* POPULAR SERVICES */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              {selectedCategory === 'all' ? 'Popular services' : 'Available services'}
            </Text>
            <Text style={styles.sectionSubtitle}>
              {filteredServices.length} services available
            </Text>
          </View>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{filteredServices.length}</Text>
          </View>
        </View>

        <View style={styles.serviceGrid}>
          {filteredServices.map((service) => (
            <TouchableOpacity
              key={service.id}
              style={styles.serviceCard}
              activeOpacity={0.8}
              onPress={() => openService(service.name)}
            >
              <View style={styles.serviceTop}>
                <View style={[styles.serviceIcon, { backgroundColor: service.color }]}>
                  <Ionicons
                    name={service.icon}
                    size={26}
                    color={service.tint}
                  />
                </View>

                {service.popular && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularText}>POPULAR</Text>
                  </View>
                )}
              </View>

              <Text style={styles.serviceName}>{service.name}</Text>
              <Text style={styles.serviceDescription}>
                {service.description}
              </Text>

              <View style={styles.serviceFooter}>
                <Text style={styles.serviceAction}>View service</Text>
                <Ionicons name="arrow-forward" size={15} color="#315FC4" />
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {filteredServices.length === 0 && (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="search-outline" size={29} color="#8292A8" />
            </View>
            <Text style={styles.emptyTitle}>No services found</Text>
            <Text style={styles.emptySubtitle}>
              Try another search or category.
            </Text>
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => {
                setSearch('');
                setSelectedCategory('all');
              }}
            >
              <Text style={styles.clearText}>Clear filters</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* SUPPORT NOTE */}
        <View style={styles.supportNote}>
          <Ionicons name="information-circle-outline" size={19} color="#4771AE" />
          <Text style={styles.supportText}>
            Service availability depends on your university.
          </Text>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerBrand}>REZARK CAMPUS</Text>
          <Text style={styles.footerCaption}>UNIVERSITY SERVICES, CONNECTED.</Text>
        </View>
      </ScrollView>
      </FadeIn>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F6F8FC',
    ...screenBackground,
  },
  container: {
    paddingHorizontal: 19,
    paddingTop: 9,
    paddingBottom: 35,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 27,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIcon: {
    width: 41,
    height: 41,
    borderRadius: 13,
    backgroundColor: '#203D6C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    color: '#172554',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  brandSub: {
    color: '#8995A6',
    fontSize: 10,
    letterSpacing: 2.5,
    marginTop: 2,
  },
  requestButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8EDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  intro: {
    marginBottom: 19,
  },
  eyebrow: {
    color: '#315FC4',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.7,
    marginBottom: 9,
  },
  heading: {
    color: '#172554',
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  subtitle: {
    color: '#7E8B9E',
    fontSize: 12,
    marginTop: 7,
  },

  searchBox: {
    height: 54,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8EDF4',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    color: '#26364F',
    fontSize: 12,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 28,
    marginBottom: 15,
  },
  sectionTitle: {
    color: '#172554',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  sectionSubtitle: {
    color: '#8995A6',
    fontSize: 10,
    marginTop: 5,
  },

  categoryList: {
    gap: 11,
    paddingRight: 5,
  },
  categoryItem: {
    width: 77,
    minHeight: 92,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9EDF3',
    paddingVertical: 10,
    gap: 7,
    ...glassSurface,
  },
  categoryItemActive: {
    backgroundColor: '#315FC4',
    borderColor: '#315FC4',
  },
  categoryIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryName: {
    color: '#596A82',
    fontSize: 10,
    fontWeight: '700',
  },
  categoryNameActive: {
    color: '#FFFFFF',
  },

  featuredBanner: {
    marginTop: 25,
    minHeight: 177,
    borderRadius: 21,
    backgroundColor: '#213E6C',
    padding: 18,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    ...heroGradient,
  },
  featuredCopy: {
    flex: 1,
    zIndex: 2,
  },
  featuredLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  featuredDot: {
    width: 6,
    height: 6,
    borderRadius: 4,
    backgroundColor: '#9ED1BB',
  },
  featuredEyebrow: {
    color: '#CFDDF0',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  featuredTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    lineHeight: 29,
    letterSpacing: -0.7,
    marginTop: 15,
  },
  featuredSubtitle: {
    color: '#D1DDED',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 8,
    maxWidth: 195,
  },
  featuredArtwork: {
    width: 100,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },
  artworkCircle: {
    width: 79,
    height: 79,
    borderRadius: 28,
    backgroundColor: '#496993',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-8deg' }],
  },
  artworkBadge: {
    position: 'absolute',
    bottom: 12,
    right: 3,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: '#26956E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#213E6C',
  },

  countBadge: {
    width: 30,
    height: 30,
    borderRadius: 11,
    backgroundColor: '#EAF1FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    color: '#315FC4',
    fontSize: 11,
    fontWeight: '900',
  },

  serviceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  serviceCard: {
    width: '48.4%',
    minHeight: 184,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9EDF3',
    borderRadius: 18,
    padding: 13,
    ...glassSurface,
  },
  serviceTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  serviceIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popularBadge: {
    backgroundColor: '#FFF4E5',
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 6,
  },
  popularText: {
    color: '#B7791F',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  serviceName: {
    color: '#20314A',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 14,
  },
  serviceDescription: {
    color: '#8491A3',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 6,
    minHeight: 30,
  },
  serviceFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F0F2F6',
    marginTop: 10,
    paddingTop: 9,
  },
  serviceAction: {
    color: '#315FC4',
    fontSize: 10,
    fontWeight: '800',
  },

  emptyState: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E9EDF3',
    padding: 28,
    marginTop: 5,
  },
  emptyIcon: {
    width: 55,
    height: 55,
    borderRadius: 19,
    backgroundColor: '#EDF2F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: '#20314A',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 13,
  },
  emptySubtitle: {
    color: '#8995A6',
    fontSize: 11,
    marginTop: 6,
  },
  clearButton: {
    backgroundColor: '#EAF1FF',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginTop: 15,
  },
  clearText: {
    color: '#315FC4',
    fontSize: 11,
    fontWeight: '800',
  },

  supportNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 13,
    borderRadius: 13,
    backgroundColor: '#EAF1FB',
    marginTop: 22,
  },
  supportText: {
    flex: 1,
    color: '#607797',
    fontSize: 10,
    lineHeight: 16,
  },
  footer: {
    alignItems: 'center',
    marginTop: 31,
  },
  footerBrand: {
    color: '#52627A',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
  },
  footerCaption: {
    color: '#A0AABA',
    fontSize: 9,
    letterSpacing: 1.4,
    marginTop: 5,
  },
});
