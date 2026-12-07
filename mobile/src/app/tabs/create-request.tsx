
import { saveRequest, uploadIssuePhoto } from '@/lib/requests';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const priorities = ['Low', 'Normal', 'Urgent'] as const;
const MAX_IMAGE_SIZE = 15 * 1024 * 1024;

export default function CreateRequestScreen() {
  const { service } = useLocalSearchParams<{ service?: string }>();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [building, setBuilding] = useState('');
  const [room, setRoom] = useState('');
  const [priority, setPriority] =
    useState<'Low' | 'Normal' | 'Urgent'>('Normal');
  const [photo, setPhoto] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handlePickPhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission required',
          'Please allow photo library access to attach an issue photo.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (result.canceled || !result.assets.length) return;

      const selectedPhoto = result.assets[0];

      if (
        selectedPhoto.fileSize &&
        selectedPhoto.fileSize > MAX_IMAGE_SIZE
      ) {
        Alert.alert(
          'Image too large',
          'Please select an image smaller than 15 MB.'
        );
        return;
      }

      const extension =
        selectedPhoto.fileName?.split('.').pop()?.toLowerCase() ||
        selectedPhoto.uri.split('.').pop()?.split('?')[0].toLowerCase() ||
        '';

      const mimeType =
        selectedPhoto.mimeType?.toLowerCase() ||
        (extension === 'png'
          ? 'image/png'
          : extension === 'webp'
            ? 'image/webp'
            : extension === 'jpg' || extension === 'jpeg'
              ? 'image/jpeg'
              : '');

      if (
        !['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)
      ) {
        Alert.alert(
          'Unsupported image',
          'Please select a JPG, PNG, or WebP image.'
        );
        return;
      }

      if (!selectedPhoto.base64) {
        Alert.alert(
          'Image unavailable',
          'Could not read this image. Please select another one.'
        );
        return;
      }

      setPhoto(selectedPhoto);
    } catch (error) {
      console.error('Image selection failed:', error);
      Alert.alert('Error', 'Unable to select the image. Please try again.');
    }
  };

  const handleSubmit = async () => {
    if (
      !title.trim() ||
      !description.trim() ||
      !building.trim() ||
      !room.trim()
    ) {
      Alert.alert(
        'Missing information',
        'Please complete all required fields.'
      );
      return;
    }

    if (submitting) return;

    try {
      setSubmitting(true);

      const request = await saveRequest({
        title: title.trim(),
        service: service || 'Other assistance',
        description: description.trim(),
        building: building.trim(),
        room: room.trim(),
        priority,
        photoAttached: !!photo,
      });

      if (photo) {
        try {
          const extension =
            photo.fileName?.split('.').pop()?.toLowerCase() ||
            photo.uri.split('.').pop()?.split('?')[0].toLowerCase() ||
            '';

          const mimeType =
            photo.mimeType?.toLowerCase() ||
            (extension === 'png'
              ? 'image/png'
              : extension === 'webp'
                ? 'image/webp'
                : extension === 'jpg' || extension === 'jpeg'
                  ? 'image/jpeg'
                  : '');

          await uploadIssuePhoto(
            request.id,
            photo.base64!,
            mimeType,
            extension
          );
        } catch (photoError) {
          console.error('Photo upload failed:', photoError);

          Alert.alert(
            'Request created, photo upload failed',
            `Your request was saved, but the photo could not be uploaded.\n\nRequest ID: ${request.id}`,
            [
              {
                text: 'View my requests',
                onPress: () => router.replace('/tabs/requests'),
              },
            ]
          );
          return;
        }
      }

      Alert.alert(
        'Request submitted',
        `Your request has been saved successfully.\n\nRequest ID: ${request.id}`,
        [
          {
            text: 'View my requests',
            onPress: () => router.replace('/tabs/requests'),
          },
        ]
      );
    } catch (error) {
      console.error('Request submission failed:', error);
      Alert.alert(
        'Submission failed',
        error instanceof Error
          ? error.message
          : 'Your request could not be saved. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={21} color="#24354E" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>New service request</Text>
        <View style={{ width: 42 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.eyebrow}>CAMPUS ASSISTANCE</Text>
        <Text style={styles.heading}>Tell us what you need.</Text>
        <Text style={styles.subtitle}>
          Provide a few details so the campus team can review your request.
        </Text>

        <Text style={styles.label}>SELECTED SERVICE</Text>

        <View style={styles.selectedService}>
          <View style={styles.selectedIcon}>
            <Ionicons name="construct-outline" size={22} color="#2878E5" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.selectedName}>
              {service || 'Other assistance'}
            </Text>
            <Text style={styles.selectedCaption}>
              Campus maintenance service
            </Text>
          </View>
          <Ionicons name="checkmark-circle" size={21} color="#32945B" />
        </View>

        <Text style={styles.sectionTitle}>Issue information</Text>

        <Text style={styles.label}>REQUEST TITLE *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Ceiling fan not working"
          placeholderTextColor="#9AA5B5"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>DESCRIBE THE ISSUE *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Explain the problem and any details that may help..."
          placeholderTextColor="#9AA5B5"
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
        />

        <Text style={styles.sectionTitle}>Service location</Text>

        <Text style={styles.label}>BUILDING / BLOCK *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Hostel Block A"
          placeholderTextColor="#9AA5B5"
          value={building}
          onChangeText={setBuilding}
        />

        <Text style={styles.label}>ROOM NUMBER *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Room 204"
          placeholderTextColor="#9AA5B5"
          value={room}
          onChangeText={setRoom}
        />

        <Text style={styles.sectionTitle}>Request priority</Text>
        <Text style={styles.helperText}>
          Select how urgently you need assistance.
        </Text>

        <View style={styles.priorityRow}>
          {priorities.map((item) => {
            const active = priority === item;

            return (
              <TouchableOpacity
                key={item}
                style={[
                  styles.priorityButton,
                  active && styles.priorityActive,
                ]}
                onPress={() => setPriority(item)}
              >
                <Text
                  style={[
                    styles.priorityText,
                    active && styles.priorityTextActive,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>Attach a photo</Text>
        <Text style={styles.helperText}>
          A photo can help the campus team understand the issue.
        </Text>

        {photo ? (
          <View style={styles.previewContainer}>
            <Image
              source={{ uri: photo.uri }}
              style={styles.previewImage}
              resizeMode="cover"
            />
            <View style={styles.previewFooter}>
              <View style={{ flex: 1 }}>
                <Text style={styles.uploadTitle}>Photo selected</Text>
                <Text style={styles.uploadSubtitle}>
                  {photo.fileName || 'Issue photo'}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => setPhoto(null)}
              >
                <Ionicons name="trash-outline" size={18} color="#D64B4B" />
                <Text style={styles.removeText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.uploadBox}
            activeOpacity={0.8}
            onPress={handlePickPhoto}
          >
            <View style={styles.uploadIcon}>
              <Ionicons name="image-outline" size={25} color="#2878E5" />
            </View>
            <Text style={styles.uploadTitle}>Add an issue photo</Text>
            <Text style={styles.uploadSubtitle}>
              Select a JPG, PNG or WebP image (maximum 15 MB)
            </Text>
          </TouchableOpacity>
        )}

        <View style={styles.notice}>
          <Ionicons
            name="information-circle-outline"
            size={20}
            color="#2878E5"
          />
          <Text style={styles.noticeText}>
            Your request will first be reviewed by the campus admin. You&apos;ll see
            the proposed price and can approve it before work begins.
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.submitButton,
            submitting && styles.submitDisabled,
          ]}
          onPress={handleSubmit}
          activeOpacity={0.85}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.submitText}>Submit request</Text>
              <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.footer}>
          PLEASE PROVIDE ACCURATE INFORMATION.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    height: 55,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#F2F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 14, fontWeight: '800', color: '#24354E' },
  container: { paddingHorizontal: 21, paddingTop: 22, paddingBottom: 35 },
  eyebrow: {
    color: '#2878E5',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  heading: {
    color: '#17253C',
    fontSize: 27,
    fontWeight: '800',
    marginTop: 9,
  },
  subtitle: {
    color: '#8995A6',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
  },
  label: {
    color: '#718096',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 20,
    marginBottom: 9,
  },
  selectedService: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F4F8FE',
    borderWidth: 1,
    borderColor: '#E5EDF9',
    borderRadius: 15,
    padding: 13,
  },
  selectedIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: '#E5F0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedName: { color: '#293951', fontSize: 13, fontWeight: '800' },
  selectedCaption: { color: '#8A96A7', fontSize: 10, marginTop: 4 },
  sectionTitle: {
    color: '#1D2C43',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 29,
    marginBottom: 2,
  },
  input: {
    minHeight: 51,
    borderWidth: 1,
    borderColor: '#E7EBF1',
    backgroundColor: '#FAFBFD',
    borderRadius: 12,
    paddingHorizontal: 14,
    color: '#26364F',
    fontSize: 12,
  },
  textArea: { height: 115, paddingTop: 14 },
  helperText: {
    color: '#8995A6',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },
  priorityRow: { flexDirection: 'row', gap: 9, marginTop: 14 },
  priorityButton: {
    flex: 1,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: '#E7EBF1',
    borderRadius: 11,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  priorityActive: { backgroundColor: '#EAF2FF', borderColor: '#2878E5' },
  priorityText: { color: '#78869A', fontSize: 11, fontWeight: '700' },
  priorityTextActive: { color: '#2878E5' },
  uploadBox: {
    marginTop: 13,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#C9D8EB',
    borderRadius: 15,
    padding: 21,
    alignItems: 'center',
    backgroundColor: '#F8FAFD',
  },
  uploadIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#E7F0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 11,
  },
  uploadTitle: { color: '#33445C', fontSize: 12, fontWeight: '800' },
  uploadSubtitle: {
    color: '#8B98AA',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 6,
  },
  previewContainer: {
    marginTop: 13,
    borderWidth: 1,
    borderColor: '#E5EDF9',
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: '#F8FAFD',
  },
  previewImage: {
    width: '100%',
    height: 190,
    backgroundColor: '#E9EEF5',
  },
  previewFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    gap: 10,
  },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    padding: 9,
    borderRadius: 9,
    backgroundColor: '#FFF0F0',
  },
  removeText: { color: '#D64B4B', fontSize: 10, fontWeight: '700' },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#F0F6FF',
    borderRadius: 13,
    padding: 14,
    marginTop: 25,
  },
  noticeText: {
    flex: 1,
    color: '#607B9E',
    fontSize: 10,
    lineHeight: 17,
  },
  submitButton: {
    height: 54,
    backgroundColor: '#216BD0',
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    marginTop: 24,
  },
  submitDisabled: { opacity: 0.65 },
  submitText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  footer: {
    color: '#A3ADBA',
    fontSize: 9,
    letterSpacing: 1.6,
    textAlign: 'center',
    marginTop: 22,
  },
});
