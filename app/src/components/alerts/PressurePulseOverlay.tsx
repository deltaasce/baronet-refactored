import React from 'react';
import { View, Text, StyleSheet, Modal } from 'react-native';
import { colors } from '../../theme/colors';
import { Button } from '../common/Button';

export const PressurePulseOverlay: React.FC<{ visible: boolean; onClose: () => void }> = ({ visible, onClose }) => (
  <Modal visible={visible} transparent animationType="slide">
    <View style={styles.overlay}>
      <Text style={styles.title}>🚨 PRESSURE PULSE</Text>
      <Text style={styles.message}>Immediate extreme pressure drop detected in your vicinity. High risk of localized flood.</Text>
      <Button title="Dismiss Alarm" onPress={onClose} />
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(239, 68, 68, 0.95)', justifyContent: 'center', padding: 24, alignItems: 'center' },
  title: { fontSize: 32, fontWeight: 'bold', color: colors.text, marginBottom: 16 },
  message: { fontSize: 18, color: colors.text, textAlign: 'center', marginBottom: 24 }
});
