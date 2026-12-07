
import { supabase } from '@/lib/supabase';
import { decode } from 'base64-arraybuffer';
import * as Crypto from 'expo-crypto';

const BUCKET = 'food-review-photos';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export type MealType = 'breakfast' | 'lunch' | 'dinner';

export type FoodReview = {
  id: string;
  user_id: string;
  reviewer_name: string;
  food_name: string;
  hostel_name: string;
  meal_type: MealType;
  photo_path: string;
  rating: number;
  review_text: string;
  created_at: string;
  photo_url: string;
};

export type NewFoodReview = {
  foodName: string;
  hostelName: string;
  roomNumber: string;
  mealType: MealType;
  rating: number;
  reviewText: string;
  base64: string;
  mimeType: string;
  extension: string;
};

async function getStudentContext() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Please sign in to submit or view food reviews.');
  }

  const { data: membership, error } = await supabase
    .from('university_memberships')
    .select('university_id')
    .eq('user_id', user.id)
    .eq('role', 'student')
    .eq('status', 'active')
    .eq('is_default', true)
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);

  if (!membership) {
    throw new Error('No active student university membership found.');
  }

  return {
    userId: user.id,
    universityId: membership.university_id,
  };
}

export async function getFoodReviews(
  mealType?: MealType | 'all',
  hostelName?: string
): Promise<FoodReview[]> {
  const { universityId } = await getStudentContext();

  let query = supabase
    .from('food_reviews')
    .select(
      'id, user_id, reviewer_name, food_name, hostel_name, meal_type, photo_path, rating, review_text, created_at'
    )
    .eq('university_id', universityId)
    .eq('status', 'published')
    .order('created_at', { ascending: false });

  if (mealType && mealType !== 'all') {
    query = query.eq('meal_type', mealType);
  }

  if (hostelName && hostelName !== 'all') {
    query = query.eq('hostel_name', hostelName);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Unable to load food reviews: ${error.message}`);
  }

  return Promise.all(
    (data ?? []).map(async (review) => {
      const { data: signedImage, error: imageError } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(review.photo_path, 3600);

      if (imageError) {
        console.warn('Food photo URL error:', imageError.message);
      }

      return {
        ...review,
        meal_type: review.meal_type as MealType,
        photo_url: signedImage?.signedUrl ?? '',
      };
    })
  );
}

export async function createFoodReview(
  input: NewFoodReview
): Promise<string> {
  const { userId, universityId } = await getStudentContext();

  const foodName = input.foodName.trim();
  const hostelName = input.hostelName.trim();
  const roomNumber = input.roomNumber.trim();
  const reviewText = input.reviewText.trim();

  if (!foodName || !hostelName || !roomNumber || !reviewText) {
    throw new Error('Please complete all required fields.');
  }

  if (!input.base64) {
    throw new Error('Please select a food photo.');
  }

  if (input.rating < 1 || input.rating > 5) {
    throw new Error('Please select a rating between 1 and 5.');
  }

  const mimeType = input.mimeType.toLowerCase();
  const extension = input.extension.toLowerCase();

  const allowedTypes: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
  };

  if (
    !allowedTypes[extension] ||
    allowedTypes[extension] !== mimeType
  ) {
    throw new Error('Only JPG, PNG and WebP images are supported.');
  }

  const imageBuffer = decode(input.base64);

  if (imageBuffer.byteLength > MAX_IMAGE_SIZE) {
    throw new Error('Please select an image smaller than 5 MB.');
  }

  const reviewId = Crypto.randomUUID();

  // Required Storage policy path: university_id/user_id/review_id.extension
  const photoPath = `${universityId}/${userId}/${reviewId}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(photoPath, imageBuffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Photo upload failed: ${uploadError.message}`);
  }

  const { error: reviewError } = await supabase
    .from('food_reviews')
    .insert({
      id: reviewId,
      university_id: universityId,
      user_id: userId,
      food_name: foodName,
      hostel_name: hostelName,
      meal_type: input.mealType,
      photo_path: photoPath,
      rating: input.rating,
      review_text: reviewText,
      status: 'published',
    });

  if (reviewError) {
    await supabase.storage.from(BUCKET).remove([photoPath]);
    throw new Error(`Review could not be saved: ${reviewError.message}`);
  }

  const { error: privateError } = await supabase
    .from('food_review_private')
    .insert({
      review_id: reviewId,
      user_id: userId,
      room_number: roomNumber,
    });

  if (privateError) {
    await supabase
      .from('food_reviews')
      .delete()
      .eq('id', reviewId);

    await supabase.storage.from(BUCKET).remove([photoPath]);

    throw new Error(
      `Private room details could not be saved: ${privateError.message}`
    );
  }

  return reviewId;
}

export type UpdateFoodReview = {
  foodName: string;
  hostelName: string;
  roomNumber: string;
  mealType: MealType;
  rating: number;
  reviewText: string;
  base64?: string;
  mimeType?: string;
  extension?: string;
};

export async function updateFoodReview(
  reviewId: string,
  input: UpdateFoodReview
): Promise<void> {
  const { userId, universityId } = await getStudentContext();

  const foodName = input.foodName.trim();
  const hostelName = input.hostelName.trim();
  const roomNumber = input.roomNumber.trim();
  const reviewText = input.reviewText.trim();

  if (!foodName || !hostelName || !roomNumber || !reviewText) {
    throw new Error('Please complete all required fields.');
  }

  if (input.rating < 1 || input.rating > 5) {
    throw new Error('Please select a rating between 1 and 5.');
  }

  const { data: existing, error: fetchError } = await supabase
    .from('food_reviews')
    .select('photo_path')
    .eq('id', reviewId)
    .eq('user_id', userId)
    .eq('university_id', universityId)
    .single();

  if (fetchError || !existing) {
    throw new Error('Review not found or you cannot edit it.');
  }

  let newPhotoPath = existing.photo_path;

  if (input.base64) {
    const mimeType = input.mimeType?.toLowerCase() ?? '';
    const extension = input.extension?.toLowerCase() ?? '';

    const allowedTypes: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
    };

    if (
      !allowedTypes[extension] ||
      allowedTypes[extension] !== mimeType
    ) {
      throw new Error('Only JPG, PNG and WebP images are supported.');
    }

    const imageBuffer = decode(input.base64);

    if (imageBuffer.byteLength > MAX_IMAGE_SIZE) {
      throw new Error('Please select an image smaller than 5 MB.');
    }

    newPhotoPath = `${universityId}/${userId}/${reviewId}_${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(newPhotoPath, imageBuffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Photo upload failed: ${uploadError.message}`);
    }
  }

  const { error: updateError } = await supabase
    .from('food_reviews')
    .update({
      food_name: foodName,
      hostel_name: hostelName,
      meal_type: input.mealType,
      rating: input.rating,
      review_text: reviewText,
      photo_path: newPhotoPath,
      updated_at: new Date().toISOString(),
    })
    .eq('id', reviewId)
    .eq('user_id', userId);

  if (updateError) {
    if (newPhotoPath !== existing.photo_path) {
      await supabase.storage.from(BUCKET).remove([newPhotoPath]);
    }
    throw new Error(`Review update failed: ${updateError.message}`);
  }

  const { error: privateError } = await supabase
    .from('food_review_private')
    .update({ room_number: roomNumber })
    .eq('review_id', reviewId)
    .eq('user_id', userId);

  if (privateError) {
    throw new Error(
      `Review updated, but room number could not be updated: ${privateError.message}`
    );
  }

  if (newPhotoPath !== existing.photo_path) {
    await supabase.storage.from(BUCKET).remove([existing.photo_path]);
  }
}

export async function deleteFoodReview(reviewId: string): Promise<void> {
  const { userId, universityId } = await getStudentContext();

  const { data: existing, error: fetchError } = await supabase
    .from('food_reviews')
    .select('photo_path')
    .eq('id', reviewId)
    .eq('user_id', userId)
    .eq('university_id', universityId)
    .single();

  if (fetchError || !existing) {
    throw new Error('Review not found or you cannot delete it.');
  }

  const { error: deleteError } = await supabase
    .from('food_reviews')
    .delete()
    .eq('id', reviewId)
    .eq('user_id', userId);

  if (deleteError) {
    throw new Error(`Review deletion failed: ${deleteError.message}`);
  }

  const { error: photoError } = await supabase.storage
    .from(BUCKET)
    .remove([existing.photo_path]);

  if (photoError) {
    console.warn('Review deleted, but photo cleanup failed:', photoError.message);
  }
}

export async function getMyFoodReviewRoomNumber(
  reviewId: string
): Promise<string> {
  const { userId } = await getStudentContext();

  const { data, error } = await supabase
    .from('food_review_private')
    .select('room_number')
    .eq('review_id', reviewId)
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    throw new Error('Unable to load your private room details.');
  }

  return data.room_number;
}
