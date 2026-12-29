import QrAssetScannerModal from '@/components/qr-asset-scanner-modal';
import type { CampusAsset } from '@/lib/governance';
import {
  enqueueOfflineRequest,
  isLikelyNetworkError,
} from '@/lib/offline-queue';
import { saveRequest, uploadIssuePhoto } from '@/lib/requests';
import { TAP_HIT_SLOP, toFriendlyError } from '@/lib/ui-helpers';
import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

const priorities = ['Low', 'Normal', 'Urgent'] as const;
const MAX_IMAGE_SIZE = 15 * 1024 * 1024;

type FieldErrors = {
  title?: string;
  description?: string;
  building?: string;
  room?: string;
};

function isNetworkFailure(err: unknown): boolean {
  if (isLikelyNetworkError(err)) {
    return true;
  }

  const rawMessage =
    typeof err === 'string'
      ? err
      : err && typeof err === 'object'
        ? [
            'message' in err ? String((err as { message?: unknown }).message ?? '') : '',
            'details' in err ? String((err as { details?: unknown }).details ?? '') : '',
            'error_description' in err
              ? String((err as { error_description?: unknown }).error_description ?? '')
              : '',
          ].join(' ')
        : '';

  const normalized = rawMessage.toLowerCase();
  return (
    normalized.includes('network request failed') ||
    normalized.includes('failed to fetch') ||
    normalized.includes('fetch failed') ||
    normalized.includes('networkerror') ||
    normalized.includes('no internet') ||
    normalized.includes('offline') ||
    normalized.includes('timed out') ||
    normalized.includes('econnrefused') ||
    normalized.includes('could not resolve host')
  );
}

function extractPhotoMeta(asset: ImagePicker.ImagePickerAsset) {
  const extension =
    asset.fileName?.split('.').pop()?.toLowerCase() ||
    asset.uri.split('.').pop()?.split('?')[0].toLowerCase() ||
    'jpg';

  const normalizedExt = ['jpg', 'jpeg', 'png', 'webp'].includes(extension)
    ? extension
    : 'jpg';

  const mimeType =
    asset.mimeType?.toLowerCase() ||
    (normalizedExt === 'png'
      ? 'image/png'
      : normalizedExt === 'webp'
        ? 'image/webp'
        : 'image/jpeg');

  return { extension: normalizedExt, mimeType };
}

export default function CreateRequestScreen() {
  const { service } = useLocalSearchParams<{ service?: string }>();
  const insets = useSafeAreaInsets();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [building, setBuilding] = useState('');
  const [room, setRoom] = useState('');
  const [priority, setPriority] =
    useState<'Low' | 'Normal' | 'Urgent'>('Normal');
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [linkedAsset, setLinkedAsset] = useState<CampusAsset | null>(null);
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const selectedServiceLabel =
    linkedAsset?.category || service || 'General maintenance';

  const clearFieldError = (field: keyof FieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleAssetResolved = (asset: CampusAsset) => {
    setLinkedAsset(asset);
    setBuilding(asset.building);
    if (asset.room) {
      setRoom(asset.room);
    }
    if (!title.trim()) {
      setTitle(`${asset.assetName} issue`);
    }
    setFieldErrors({});
  };

  const handleSelectPhoto = async (source: 'camera' | 'library') => {
    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission required',
          source === 'camera'
            ? 'Please allow camera access to photograph the issue.'
            : 'Please allow photo library access to attach an issue photo.'
        );
        return;
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              quality: 0.7,
              base64: true,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              quality: 0.7,
              base64: true,
            });

      if (result.canceled || !result.assets.length) return;

      const selectedPhoto = result.assets[0];

      if (selectedPhoto.fileSize && selectedPhoto.fileSize > MAX_IMAGE_SIZE) {
        Alert.alert(
          'Image too large',
          'Please select an image smaller than 15 MB.'
        );
        return;
      }

      const { mimeType } = extractPhotoMeta(selectedPhoto);
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
        Alert.alert(
          'Unsupported image',
          'Please select a JPG, PNG, or WebP image.'
        );
        return;
      }

      if (!selectedPhoto.base64) {
        Alert.alert(
          'Image unavailable',
          'Could not read this image. Please try another one.'
        );
        return;
      }

      setPhoto(selectedPhoto);
    } catch {
      Alert.alert('Error', 'Unable to select the image. Please try again.');
    }
  };

  const handleSubmit = async () => {
    const nextErrors: FieldErrors = {};
    if (title.trim().length < 3) {
      nextErrors.title = 'Enter a short title (at least 3 characters).';
    }
    if (description.trim().length < 5) {
      nextErrors.description = 'Describe the problem so technicians come prepared.';
    }
    if (!building.trim()) {
      nextErrors.building = 'Building or hostel block is required.';
    }
    if (!room.trim()) {
      nextErrors.room = 'Room or area number is required.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    if (submitting) return;

    const clientRequestId = Crypto.randomUUID();
    const photoMeta = photo ? extractPhotoMeta(photo) : null;

    try {
      setSubmitting(true);

      const request = await saveRequest({
        title: title.trim(),
        service: selectedServiceLabel,
        serviceId: linkedAsset?.defaultServiceId ?? null,
        assetId: linkedAsset?.id ?? null,
        clientRequestId,
        description: description.trim(),
        building: building.trim(),
        room: room.trim(),
        priority,
        photoAttached: Boolean(photo),
      });

      if (photo?.base64 && photoMeta) {
        try {
          await uploadIssuePhoto(
            request.id,
            photo.base64,
            photoMeta.mimeType,
            photoMeta.extension
          );
        } catch {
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
        'Your request has been logged with your university operations team.',
        [
          {
            text: 'View my requests',
            onPress: () => router.replace('/tabs/requests'),
          },
        ]
      );
    } catch (error) {
      if (isNetworkFailure(error)) {
        try {
          const queued = await enqueueOfflineRequest({
            clientRequestId,
            title: title.trim(),
            service: selectedServiceLabel,
            serviceId: linkedAsset?.defaultServiceId ?? null,
            assetId: linkedAsset?.id ?? null,
            description: description.trim(),
            building: building.trim(),
            room: room.trim(),
            priority,
            photo:
              photo?.base64 && photoMeta
                ? {
                    base64: photo.base64,
                    mimeType: photoMeta.mimeType,
                    extension: photoMeta.extension,
                  }
                : null,
          });

          const extraNote = queued.photoSkippedForSize
            ? '\n\nNote: Photo was too large for offline storage; the request text will sync automatically.'
            : '';

          Alert.alert(
            'Saved offline',
            `No stable internet connection detected. Your request is safely queued and will sync automatically when you are back online.${extraNote}`,
            [
              {
                text: 'View my requests',
                onPress: () => router.replace('/tabs/requests'),
              },
            ]
          );
          return;
        } catch (queueError) {
          Alert.alert(
            'Offline save failed',
            toFriendlyError(
              queueError,
              'Could not save this request locally while offline. Please try again.'
            )
          );
          return;
        }
      }

      Alert.alert(
        'Submission failed',
        toFriendlyError(
          error,
          'Your request could not be saved right now. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar barStyle="dark-content" />

        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            hitSlop={TAP_HIT_SLOP}
          >
            <Ionicons name="arrow-back" size={21} color="#24354E" />
          </TouchableOpacity>

          <Text style={styles.headerTitle} numberOfLines={1}>
            New service request
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.container,
              { paddingBottom: Math.max(insets.bottom, 16) + 88 },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.eyebrow}>CAMPUS ASSISTANCE</Text>
            <Text style={styles.heading}>Tell us what you need.</Text>
            <Text style={styles.subtitle}>
              Scan a room QR sticker to auto-fill location, or enter details
              below. Works even on weak hostel Wi-Fi.
            </Text>

            <TouchableOpacity
              style={styles.qrBanner}
              activeOpacity={0.85}
              onPress={() => setQrModalVisible(true)}
            >
              <View style={styles.qrBannerIcon}>
                <Ionicons name="qr-code-outline" size={22} color="#FFFFFF" />
              </View>
              <View style={styles.qrBannerText}>
                <Text style={styles.qrBannerTitle} numberOfLines={1}>
                  {linkedAsset
                    ? `Linked: ${linkedAsset.assetName}`
                    : 'Scan Room or Asset QR'}
                </Text>
                <Text style={styles.qrBannerSub} numberOfLines={1}>
                  {linkedAsset
                    ? `${linkedAsset.qrCode} · Tap to scan another`
                    : 'Auto-fill building, room & equipment in seconds'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#2878E5" />
            </TouchableOpacity>

            {linkedAsset ? (
              <TouchableOpacity
                style={styles.clearAssetBtn}
                onPress={() => setLinkedAsset(null)}
                hitSlop={TAP_HIT_SLOP}
              >
                <Text style={styles.clearAssetText}>Clear linked QR asset</Text>
              </TouchableOpacity>
            ) : null}

            <Text style={styles.label}>SELECTED SERVICE</Text>

            <View style={styles.selectedService}>
              <View style={styles.selectedIcon}>
                <Ionicons name="construct-outline" size={22} color="#2878E5" />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.selectedName} numberOfLines={1}>
                  {selectedServiceLabel}
                </Text>
                <Text style={styles.selectedCaption} numberOfLines={1}>
                  University-managed campus service
                </Text>
              </View>
              <Ionicons name="checkmark-circle" size={21} color="#32945B" />
            </View>

            <Text style={styles.sectionTitle}>Issue information</Text>

            <Text style={styles.label}>REQUEST TITLE *</Text>
            <TextInput
              style={[
                styles.input,
                fieldErrors.title ? styles.inputError : null,
              ]}
              placeholder="e.g. Ceiling fan not working"
              placeholderTextColor="#9AA5B5"
              value={title}
              onChangeText={(t) => {
                setTitle(t);
                clearFieldError('title');
              }}
            />
            {fieldErrors.title ? (
              <Text style={styles.fieldError}>{fieldErrors.title}</Text>
            ) : null}

            <Text style={styles.label}>DESCRIBE THE ISSUE *</Text>
            <TextInput
              style={[
                styles.input,
                styles.textArea,
                fieldErrors.description ? styles.inputError : null,
              ]}
              placeholder="Explain the problem and any details that may help..."
              placeholderTextColor="#9AA5B5"
              value={description}
              onChangeText={(t) => {
                setDescription(t);
                clearFieldError('description');
              }}
              multiline
              textAlignVertical="top"
            />
            {fieldErrors.description ? (
              <Text style={styles.fieldError}>{fieldErrors.description}</Text>
            ) : null}

            <Text style={styles.sectionTitle}>Service location</Text>

            <Text style={styles.label}>BUILDING / BLOCK *</Text>
            <TextInput
              style={[
                styles.input,
                fieldErrors.building ? styles.inputError : null,
              ]}
              placeholder="e.g. Hostel Block A"
              placeholderTextColor="#9AA5B5"
              value={building}
              onChangeText={(t) => {
                setBuilding(t);
                clearFieldError('building');
              }}
            />
            {fieldErrors.building ? (
              <Text style={styles.fieldError}>{fieldErrors.building}</Text>
            ) : null}

            <Text style={styles.label}>ROOM NUMBER *</Text>
            <TextInput
              style={[
                styles.input,
                fieldErrors.room ? styles.inputError : null,
              ]}
              placeholder="e.g. Room 204"
              placeholderTextColor="#9AA5B5"
              value={room}
              onChangeText={(t) => {
                setRoom(t);
                clearFieldError('room');
              }}
            />
            {fieldErrors.room ? (
              <Text style={styles.fieldError}>{fieldErrors.room}</Text>
            ) : null}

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
              A photo helps the technician arrive with the right parts.
            </Text>

            {photo ? (
              <View style={styles.previewContainer}>
                <Image
                  source={{ uri: photo.uri }}
                  style={styles.previewImage}
                  resizeMode="cover"
                />
                <View style={styles.previewFooter}>
                  <View style={styles.flexOne}>
                    <Text style={styles.uploadTitle}>Photo selected</Text>
                    <Text style={styles.uploadSubtitle} numberOfLines={1}>
                      {photo.fileName || 'Issue photo'}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => setPhoto(null)}
                    hitSlop={TAP_HIT_SLOP}
                  >
                    <Ionicons name="trash-outline" size={18} color="#D64B4B" />
                    <Text style={styles.removeText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.photoActionRow}>
                <TouchableOpacity
                  style={styles.photoActionBox}
                  activeOpacity={0.8}
                  onPress={() => void handleSelectPhoto('camera')}
                >
                  <View style={styles.uploadIcon}>
                    <Ionicons name="camera-outline" size={23} color="#2878E5" />
                  </View>
                  <Text style={styles.uploadTitle}>Take photo</Text>
                  <Text style={styles.uploadSubtitle}>Use camera</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.photoActionBox}
                  activeOpacity={0.8}
                  onPress={() => void handleSelectPhoto('library')}
                >
                  <View style={styles.uploadIcon}>
                    <Ionicons name="image-outline" size={23} color="#2878E5" />
                  </View>
                  <Text style={styles.uploadTitle}>Choose photo</Text>
                  <Text style={styles.uploadSubtitle}>JPG / PNG / WebP</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.notice}>
              <Ionicons
                name="shield-checkmark-outline"
                size={20}
                color="#2878E5"
              />
              <Text style={styles.noticeText}>
                Your request will be reviewed by authorised university
                operators, assigned to a campus technician, and closed only
                after your confirmation.
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.submitButton, submitting && styles.submitDisabled]}
              onPress={() => void handleSubmit()}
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
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <QrAssetScannerModal
        visible={qrModalVisible}
        onClose={() => setQrModalVisible(false)}
        onAssetResolved={handleAssetResolved}
      />
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    minHeight: 56,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F3F7',
  },
  headerSpacer: { width: 44 },
  flexOne: { flex: 1 },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#F2F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '800',
    color: '#24354E',
  },
  container: { paddingHorizontal: 20, paddingTop: 18 },
  eyebrow: {
    color: '#2878E5',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  heading: {
    color: '#17253C',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 8,
  },
  subtitle: {
    color: '#8995A6',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
  },
  qrBanner: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#EEF5FF',
    borderWidth: 1,
    borderColor: '#CFE1FC',
    borderRadius: 16,
    padding: 13,
  },
  qrBannerIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#2878E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrBannerText: { flex: 1 },
  qrBannerTitle: { fontSize: 13, fontWeight: '800', color: '#17253C' },
  qrBannerSub: { fontSize: 11, color: '#5B708E', marginTop: 3 },
  clearAssetBtn: {
    alignSelf: 'flex-end',
    marginTop: 6,
    paddingVertical: 6,
  },
  clearAssetText: { fontSize: 11, fontWeight: '700', color: '#D64B4B' },
  label: {
    color: '#718096',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 18,
    marginBottom: 8,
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
  selectedCaption: { color: '#8A96A7', fontSize: 11, marginTop: 3 },
  sectionTitle: {
    color: '#1D2C43',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 26,
    marginBottom: 2,
  },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: '#E7EBF1',
    backgroundColor: '#FAFBFD',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#26364F',
    fontSize: 13,
  },
  inputError: { borderColor: '#D34E4E', backgroundColor: '#FFF9F9' },
  fieldError: {
    color: '#D34E4E',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 5,
  },
  textArea: { minHeight: 112 },
  helperText: {
    color: '#8995A6',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },
  priorityRow: { flexDirection: 'row', gap: 9, marginTop: 12 },
  priorityButton: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E7EBF1',
    borderRadius: 11,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  priorityActive: { backgroundColor: '#EAF2FF', borderColor: '#2878E5' },
  priorityText: { color: '#78869A', fontSize: 12, fontWeight: '700' },
  priorityTextActive: { color: '#2878E5' },
  photoActionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  photoActionBox: {
    flex: 1,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#C9D8EB',
    borderRadius: 15,
    padding: 16,
    alignItems: 'center',
    backgroundColor: '#F8FAFD',
  },
  uploadIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#E7F0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  uploadTitle: { color: '#33445C', fontSize: 12, fontWeight: '800' },
  uploadSubtitle: {
    color: '#8B98AA',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 3,
  },
  previewContainer: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#E5EDF9',
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: '#F8FAFD',
  },
  previewImage: { width: '100%', height: 190, backgroundColor: '#E9EEF5' },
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
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 9,
    backgroundColor: '#FFF0F0',
  },
  removeText: { color: '#D64B4B', fontSize: 11, fontWeight: '700' },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#F0F6FF',
    borderRadius: 13,
    padding: 14,
    marginTop: 22,
  },
  noticeText: { flex: 1, color: '#607B9E', fontSize: 11, lineHeight: 17 },
  submitButton: {
    minHeight: 54,
    backgroundColor: '#216BD0',
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 22,
  },
  submitDisabled: { opacity: 0.65 },
  submitText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});