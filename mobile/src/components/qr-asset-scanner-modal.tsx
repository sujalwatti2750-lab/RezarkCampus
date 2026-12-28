import KeyboardSheetModal from '@/components/keyboard-sheet-modal';
import { lookupCampusAssetByQr, type CampusAsset } from '@/lib/governance';
import { toFriendlyError } from '@/lib/ui-helpers';
import { Ionicons } from '@expo/vector-icons';
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from 'expo-camera';
import { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

type Props = {
  visible: boolean;
  onClose: () => void;
  onAssetResolved: (asset: CampusAsset) => void;
};

export default function QrAssetScannerModal({
  visible,
  onClose,
  onAssetResolved,
}: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [manualCode, setManualCode] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolveCode = async (rawCode: string) => {
    const cleaned = rawCode.trim();
    if (!cleaned) {
      setError('Enter an asset code such as RZK-BLOCK-A-204.');
      return;
    }
    if (lookingUp) return;

    setLookingUp(true);
    setError(null);
    try {
      const asset = await lookupCampusAssetByQr(cleaned);
      if (!asset) {
        setError(`No active campus asset found for QR "${cleaned}".`);
        return;
      }
      setManualCode('');
      onAssetResolved(asset);
      onClose();
    } catch (err) {
      setError(toFriendlyError(err, 'Could not verify QR code right now.'));
    } finally {
      setLookingUp(false);
    }
  };

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (lookingUp || !result.data) return;
    void resolveCode(result.data);
  };

  return (
    <KeyboardSheetModal
      visible={visible}
      eyebrow="QUICK ASSET REPORT"
      title="Scan Room or Asset QR"
      onClose={onClose}
      closeDisabled={lookingUp}
    >
      <View style={styles.cameraFrame}>
        {permission?.granted ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={lookingUp ? undefined : handleBarcodeScanned}
          />
        ) : (
          <View style={styles.permissionBox}>
            <Ionicons name="qr-code-outline" size={38} color="#2878E5" />
            <Text style={styles.permissionTitle}>
              Camera access needed to scan QR stickers
            </Text>
            <TouchableOpacity
              style={styles.permissionBtn}
              onPress={() => void requestPermission()}
            >
              <Text style={styles.permissionBtnText}>Allow Camera</Text>
            </TouchableOpacity>
          </View>
        )}

        {lookingUp ? (
          <View style={styles.scanOverlay}>
            <ActivityIndicator size="large" color="#FFFFFF" />
            <Text style={styles.scanOverlayText}>Looking up asset...</Text>
          </View>
        ) : null}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Text style={styles.manualLabel}>OR ENTER ASSET CODE MANUALLY</Text>
      <View style={styles.manualRow}>
        <TextInput
          style={styles.manualInput}
          placeholder="e.g. RZK-BLOCK-A-204"
          placeholderTextColor="#9AA5B4"
          autoCapitalize="characters"
          value={manualCode}
          onChangeText={(text) => {
            setManualCode(text);
            if (error) setError(null);
          }}
          editable={!lookingUp}
        />
        <TouchableOpacity
          style={[
            styles.lookupBtn,
            (!manualCode.trim() || lookingUp) && styles.disabledBtn,
          ]}
          onPress={() => void resolveCode(manualCode)}
          disabled={!manualCode.trim() || lookingUp}
        >
          <Text style={styles.lookupBtnText}>Lookup</Text>
        </TouchableOpacity>
      </View>
    </KeyboardSheetModal>
  );
}

const styles = StyleSheet.create({
  cameraFrame: {
    height: 220,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionBox: {
    alignItems: 'center',
    padding: 20,
    gap: 10,
    backgroundColor: '#F4F8FE',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
  },
  permissionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'center',
  },
  permissionBtn: {
    backgroundColor: '#2878E5',
    paddingHorizontal: 18,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 10,
  },
  permissionBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  scanOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  scanOverlayText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  errorText: {
    color: '#D34E4E',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 12,
  },
  manualLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 8,
  },
  manualRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  manualInput: {
    flex: 1,
    minHeight: 46,
    backgroundColor: '#F5F7FB',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 13,
    color: '#172B4D',
  },
  lookupBtn: {
    backgroundColor: '#2878E5',
    paddingHorizontal: 16,
    minHeight: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lookupBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  disabledBtn: {
    opacity: 0.5,
  },
});