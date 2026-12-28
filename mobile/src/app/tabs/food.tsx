import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import {
  createFoodReview,
  deleteFoodReview,
  FoodReview,
  getFoodReviews,
  getMyFoodReviewRoomNumber,
  MealType,
  updateFoodReview,
} from '@/lib/food-reviews';
import { supabase } from '@/lib/supabase';
import { AppText as Text } from '@/components/ui/app-text';
import { glassSurface, primaryGradient, screenBackground } from '@/components/ui/glass';
import { FadeIn } from '@/components/ui/fade-in';

type MealFilter = MealType | 'all';

type SelectedPhoto = {
  base64: string;
  mimeType: string;
  extension: string;
  uri: string;
};

const MEALS: { label: string; value: MealFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Breakfast', value: 'breakfast' },
  { label: 'Lunch', value: 'lunch' },
  { label: 'Dinner', value: 'dinner' },
];


const HOSTELS = [
  'Hostel 1',
  'Hostel 2',
  'Hostel 3',
  'Hostel 4',
];

const EMPTY_FORM = {
  foodName: '',
  hostelName: '',
  roomNumber: '',
  mealType: 'lunch' as MealType,
  rating: 5,
  reviewText: '',
};

export default function FoodScreen() {
  const [reviews, setReviews] = useState<FoodReview[]>([]);
  const [filter, setFilter] = useState<MealFilter>('all');
  const [myUserId, setMyUserId] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingReview, setEditingReview] = useState<FoodReview | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [photo, setPhoto] = useState<SelectedPhoto | null>(null);
  const [existingPhotoUrl, setExistingPhotoUrl] = useState('');

  const loadReviews = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error('Please sign in to view food reviews.');
      }

      setMyUserId(user.id);

      const data = await getFoodReviews(filter);
      setReviews(data);
    } catch (error) {
      Alert.alert(
        'Unable to load reviews',
        error instanceof Error ? error.message : 'Please try again.'
      );
    }
  }, [filter]);

  useEffect(() => {
    let mounted = true;

    async function initialLoad() {
      setLoading(true);
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          throw new Error('Please sign in to view food reviews.');
        }

        if (mounted) setMyUserId(user.id);

        const data = await getFoodReviews(filter);
        if (mounted) setReviews(data);
      } catch (error) {
        if (mounted) {
          Alert.alert(
            'Unable to load reviews',
            error instanceof Error ? error.message : 'Please try again.'
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initialLoad();

    return () => {
      mounted = false;
    };
  }, [filter]);

  const refresh = async () => {
    setRefreshing(true);
    await loadReviews();
    setRefreshing(false);
  };

  const openNewReview = () => {
    setEditingReview(null);
    setForm(EMPTY_FORM);
    setPhoto(null);
    setExistingPhotoUrl('');
    setModalVisible(true);
  };

  const openEditReview = async (review: FoodReview) => {
    try {
      const roomNumber = await getMyFoodReviewRoomNumber(review.id);

      setEditingReview(review);
      setForm({
        foodName: review.food_name,
        hostelName: review.hostel_name,
        roomNumber,
        mealType: review.meal_type,
        rating: review.rating,
        reviewText: review.review_text,
      });
      setPhoto(null);
      setExistingPhotoUrl(review.photo_url);
      setModalVisible(true);
    } catch (error) {
      Alert.alert(
        'Unable to edit',
        error instanceof Error ? error.message : 'Please try again.'
      );
    }
  };

  const choosePhoto = async () => {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        'Permission required',
        'Allow photo library access to upload food pictures.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
      base64: true,
    });

    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];

    if (!asset.base64) {
      Alert.alert('Photo error', 'Could not read the selected image.');
      return;
    }

    const mimeType = asset.mimeType?.toLowerCase() || 'image/jpeg';
    const extension =
      mimeType === 'image/png'
        ? 'png'
        : mimeType === 'image/webp'
          ? 'webp'
          : 'jpg';

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
      Alert.alert('Unsupported image', 'Choose a JPG, PNG or WebP image.');
      return;
    }

    const approximateSize = (asset.base64.length * 3) / 4;

    if (approximateSize > 5 * 1024 * 1024) {
      Alert.alert('Image too large', 'Choose an image smaller than 5 MB.');
      return;
    }

    setPhoto({
      base64: asset.base64,
      mimeType,
      extension,
      uri: asset.uri,
    });
  };

  const submitReview = async () => {
    if (
      !form.foodName.trim() ||
      !form.hostelName.trim() ||
      !form.roomNumber.trim() ||
      !form.reviewText.trim()
    ) {
      Alert.alert('Missing details', 'Please complete all fields.');
      return;
    }

    if (!editingReview && !photo) {
      Alert.alert('Photo required', 'Please add a photo of the food.');
      return;
    }

    setSaving(true);

    try {
      if (editingReview) {
        await updateFoodReview(editingReview.id, {
          ...form,
          ...(photo
            ? {
                base64: photo.base64,
                mimeType: photo.mimeType,
                extension: photo.extension,
              }
            : {}),
        });
      } else {
        if (!photo) throw new Error('Please select a food photo.');

        await createFoodReview({
          ...form,
          base64: photo.base64,
          mimeType: photo.mimeType,
          extension: photo.extension,
        });
      }

      setModalVisible(false);
      setEditingReview(null);
      setForm(EMPTY_FORM);
      setPhoto(null);
      await loadReviews();

      Alert.alert(
        'Success',
        editingReview ? 'Your review has been updated.' : 'Your review has been published.'
      );
    } catch (error) {
      Alert.alert(
        'Could not save review',
        error instanceof Error ? error.message : 'Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (review: FoodReview) => {
    Alert.alert(
      'Delete review?',
      'This will permanently delete your review and its private room details.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteFoodReview(review.id);
              await loadReviews();
              Alert.alert('Deleted', 'Your review has been deleted.');
            } catch (error) {
              Alert.alert(
                'Delete failed',
                error instanceof Error ? error.message : 'Please try again.'
              );
            }
          },
        },
      ]
    );
  };

  const renderReview = ({ item }: { item: FoodReview }) => {
    const isOwner = item.user_id === myUserId;

    return (
      <View style={styles.reviewCard}>
        {item.photo_url ? (
          <Image source={{ uri: item.photo_url }} style={styles.foodImage} />
        ) : (
          <View style={[styles.foodImage, styles.noImage]}>
            <Ionicons name="image-outline" size={36} color="#9AA6B5" />
          </View>
        )}

        <View style={styles.reviewContent}>
          <View style={styles.reviewTopRow}>
            <View style={styles.flex}>
              <Text style={styles.foodName}>{item.food_name}</Text>
              <Text style={styles.hostelName}>{item.hostel_name}</Text>
            </View>
            <Text style={styles.rating}>★ {item.rating}/5</Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.mealBadge}>
              {item.meal_type.toUpperCase()}
            </Text>
            <Text style={styles.reviewer}>By {item.reviewer_name}</Text>
          </View>

          <Text style={styles.reviewText}>{item.review_text}</Text>

          <View style={styles.reviewFooter}>
            <Text style={styles.dateText}>
              {new Date(item.created_at).toLocaleDateString()}
            </Text>

            {isOwner && (
              <View style={styles.ownerActions}>
                <Pressable
                  style={styles.actionButton}
                  onPress={() => openEditReview(item)}
                >
                  <Ionicons name="create-outline" size={17} color="#1765CC" />
                  <Text style={styles.editText}>Edit</Text>
                </Pressable>

                <Pressable
                  style={styles.actionButton}
                  onPress={() => confirmDelete(item)}
                >
                  <Ionicons name="trash-outline" size={17} color="#D83B45" />
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.heading}>Campus Food</Text>
          <Text style={styles.subtitle}>Discover what students are eating</Text>
        </View>

        <Pressable style={styles.addButton} onPress={openNewReview}>
          <Ionicons name="add" size={22} color="#FFFFFF" />
          <Text style={styles.addButtonText}>Review</Text>
        </Pressable>
      </View>

      <View style={styles.filters}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {MEALS.map((meal) => (
            <Pressable
              key={meal.value}
              onPress={() => setFilter(meal.value)}
              style={[
                styles.filterChip,
                filter === meal.value && styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === meal.value && styles.activeFilterText,
                ]}
              >
                {meal.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1765CC" />
          <Text style={styles.loadingText}>Loading food reviews...</Text>
        </View>
      ) : (
        <FlatList
          data={reviews}
          keyExtractor={(item) => item.id}
          renderItem={renderReview}
          contentContainerStyle={styles.feed}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="restaurant-outline" size={48} color="#AAB4C2" />
              <Text style={styles.emptyTitle}>No reviews yet</Text>
              <Text style={styles.emptyText}>
                Be the first to share today&apos;s food experience.
              </Text>
              <Pressable style={styles.emptyButton} onPress={openNewReview}>
                <Text style={styles.emptyButtonText}>Write a review</Text>
              </Pressable>
            </View>
          }
        />
      )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingReview ? 'Edit review' : 'Write a review'}
            </Text>
            <Pressable onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={27} color="#253247" />
            </Pressable>
          </View>

          <FadeIn style={{ flex: 1 }}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.form}
          >
            <Text style={styles.inputLabel}>Food name *</Text>
            <TextInput
              value={form.foodName}
              onChangeText={(value) =>
                setForm((current) => ({ ...current, foodName: value }))
              }
              placeholder="e.g. Paneer, Dal Rice"
              style={styles.input}
            />

            <Text style={styles.inputLabel}>Hostel *</Text>
            <View style={styles.optionRow}>
              {HOSTELS.map((hostel) => (
                <Pressable
                  key={hostel}
                  onPress={() =>
                    setForm((current) => ({ ...current, hostelName: hostel }))
                  }
                  style={[
                    styles.option,
                    form.hostelName === hostel && styles.selectedOption,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      form.hostelName === hostel && styles.selectedOptionText,
                    ]}
                  >
                    {hostel}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.inputLabel}>Room number (private) *</Text>
            <TextInput
              value={form.roomNumber}
              onChangeText={(value) =>
                setForm((current) => ({ ...current, roomNumber: value }))
              }
              placeholder="Your room number"
              style={styles.input}
            />
            <Text style={styles.helperText}>
              Your room number is stored privately and is not shown on reviews.
            </Text>

            <Text style={styles.inputLabel}>Meal *</Text>
            <View style={styles.optionRow}>
              {(['breakfast', 'lunch', 'dinner'] as MealType[]).map((meal) => (
                <Pressable
                  key={meal}
                  onPress={() =>
                    setForm((current) => ({ ...current, mealType: meal }))
                  }
                  style={[
                    styles.option,
                    form.mealType === meal && styles.selectedOption,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      form.mealType === meal && styles.selectedOptionText,
                    ]}
                  >
                    {meal.charAt(0).toUpperCase() + meal.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.inputLabel}>Rating *</Text>
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable
                  key={star}
                  onPress={() =>
                    setForm((current) => ({ ...current, rating: star }))
                  }
                >
                  <Ionicons
                    name={star <= form.rating ? 'star' : 'star-outline'}
                    size={34}
                    color="#F4B740"
                  />
                </Pressable>
              ))}
            </View>

            <Text style={styles.inputLabel}>Food photo *</Text>
            <Pressable style={styles.photoPicker} onPress={choosePhoto}>
              {photo?.uri || existingPhotoUrl ? (
                <Image
                  source={{ uri: photo?.uri || existingPhotoUrl }}
                  style={styles.previewImage}
                />
              ) : (
                <>
                  <Ionicons name="camera-outline" size={30} color="#1765CC" />
                  <Text style={styles.photoText}>Choose food photo</Text>
                  <Text style={styles.helperText}>JPG, PNG or WebP · Max 5 MB</Text>
                </>
              )}
            </Pressable>

            <Text style={styles.inputLabel}>Your review *</Text>
            <TextInput
              value={form.reviewText}
              onChangeText={(value) =>
                setForm((current) => ({ ...current, reviewText: value }))
              }
              placeholder="Describe the taste, quality and quantity..."
              multiline
              textAlignVertical="top"
              style={[styles.input, styles.reviewInput]}
            />

            <Pressable
              style={[styles.submitButton, saving && styles.disabledButton]}
              onPress={submitReview}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>
                  {editingReview ? 'Save changes' : 'Publish review'}
                </Text>
              )}
            </Pressable>
          </ScrollView>
          </FadeIn>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
    ...screenBackground,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heading: {
    fontSize: 25,
    fontWeight: '800',
    color: '#17253C',
  },
  subtitle: {
    fontSize: 13,
    color: '#7D899B',
    marginTop: 4,
  },
  addButton: {
    backgroundColor: '#1765CC',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    ...primaryGradient,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  filters: {
    paddingBottom: 10,
  },
  filterChip: {
    marginLeft: 12,
    paddingHorizontal: 17,
    paddingVertical: 9,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5EAF1',
  },
  activeFilter: {
    backgroundColor: '#1765CC',
    borderColor: '#1765CC',
  },
  filterText: {
    color: '#647187',
    fontWeight: '600',
    fontSize: 13,
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  feed: {
    padding: 14,
    paddingBottom: 30,
    flexGrow: 1,
  },
  reviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    marginBottom: 15,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EDF0F5',
    ...glassSurface,
  },
  foodImage: {
    width: '100%',
    height: 205,
    backgroundColor: '#EDF1F6',
  },
  noImage: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  reviewContent: {
    padding: 15,
  },
  reviewTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  flex: {
    flex: 1,
  },
  foodName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#17253C',
  },
  hostelName: {
    fontSize: 12,
    color: '#8390A2',
    marginTop: 3,
  },
  rating: {
    color: '#B77912',
    fontWeight: '800',
    fontSize: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 10,
  },
  mealBadge: {
    color: '#1765CC',
    backgroundColor: '#EAF2FF',
    overflow: 'hidden',
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
    fontSize: 10,
    fontWeight: '800',
  },
  reviewer: {
    color: '#758297',
    fontSize: 12,
  },
  reviewText: {
    color: '#435168',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 12,
  },
  reviewFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  dateText: {
    color: '#9AA5B4',
    fontSize: 11,
  },
  ownerActions: {
    flexDirection: 'row',
    gap: 15,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  editText: {
    color: '#1765CC',
    fontSize: 12,
    fontWeight: '700',
  },
  deleteText: {
    color: '#D83B45',
    fontSize: 12,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#7D899B',
  },
  empty: {
    flex: 1,
    minHeight: 350,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#253247',
    marginTop: 15,
  },
  emptyText: {
    color: '#8490A1',
    textAlign: 'center',
    marginTop: 7,
    lineHeight: 20,
  },
  emptyButton: {
    backgroundColor: '#1765CC',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 18,
    ...primaryGradient,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    paddingHorizontal: 20,
    paddingVertical: 17,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF0F5',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    color: '#17253C',
    fontSize: 20,
    fontWeight: '800',
  },
  form: {
    padding: 20,
    paddingBottom: 40,
  },
  inputLabel: {
    color: '#34445C',
    fontWeight: '700',
    fontSize: 13,
    marginBottom: 8,
    marginTop: 17,
  },
  input: {
    borderWidth: 1,
    borderColor: '#DFE5ED',
    backgroundColor: '#FAFBFD',
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: '#17253C',
    fontSize: 14,
  },
  helperText: {
    color: '#909BAD',
    fontSize: 11,
    marginTop: 6,
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  option: {
    borderWidth: 1,
    borderColor: '#DFE5ED',
    backgroundColor: '#FFFFFF',
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  selectedOption: {
    backgroundColor: '#EAF2FF',
    borderColor: '#1765CC',
  },
  optionText: {
    fontSize: 12,
    color: '#647187',
    fontWeight: '600',
  },
  selectedOptionText: {
    color: '#1765CC',
  },
  stars: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 5,
  },
  photoPicker: {
    minHeight: 135,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#B8C8DD',
    borderRadius: 12,
    backgroundColor: '#F7FAFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 12,
  },
  photoText: {
    color: '#1765CC',
    fontWeight: '700',
    marginTop: 7,
  },
  previewImage: {
    width: '100%',
    height: 190,
    borderRadius: 9,
  },
  reviewInput: {
    minHeight: 110,
    paddingTop: 12,
  },
  submitButton: {
    backgroundColor: '#1765CC',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 25,
    ...primaryGradient,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
});
