import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image } from 'react-native';
import { Dropdown } from 'react-native-element-dropdown';
import * as ImagePicker from 'expo-image-picker';
// Assume ApiClient and useLocation are available
// import { ApiClient } from '../services/network/ApiClient';
// import { useLocation } from '../hooks/useLocation';
import { Card } from '../components/common/Card';
import { colors } from '../theme/colors';
import { Camera, MapPin } from 'lucide-react-native';

const REPORT_TYPES = [
  { label: 'Flooded Street', value: 'FLOODED_STREET' },
  { label: 'Standing Water', value: 'STANDING_WATER' },
  { label: 'Road Closure', value: 'ROAD_CLOSURE' },
  { label: 'Power Outage', value: 'POWER_OUTAGE' }
];

const SEVERITIES = [
  { label: '1 - Minor', value: 1 },
  { label: '2 - Moderate', value: 2 },
  { label: '3 - Severe', value: 3 },
  { label: '4 - Critical', value: 4 }
];

export const ReportScreen = ({ navigation }: any) => {
  const [type, setType] = useState('FLOODED_STREET');
  const [severity, setSeverity] = useState(2);
  const [image, setImage] = useState<string | null>(null);
  
  // Mock hook usage
  // const { currentH3 } = useLocation();
  const currentH3 = '89283082803ffff'; 

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const handleSubmit = async () => {
    try {
      /*
      await ApiClient.post('/report', {
        h3: currentH3,
        type,
        severity,
        photoBase64: image,
      });
      */
      Alert.alert(
        'Report Submitted', 
        'Thank you for protecting your community.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to submit report. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <Text style={styles.title}>Report an Issue</Text>
        <Text style={styles.subtitle}>Help others by reporting active hazards in your area.</Text>
        
        <View style={styles.locationContainer}>
          <MapPin color={colors.accent} size={20} />
          <Text style={styles.locationText}>Current Location (H3: {currentH3})</Text>
        </View>

        <Text style={styles.label}>Hazard Type</Text>
        <Dropdown
          style={styles.dropdown}
          placeholderStyle={styles.placeholderStyle}
          selectedTextStyle={styles.selectedTextStyle}
          data={REPORT_TYPES}
          labelField="label"
          valueField="value"
          value={type}
          onChange={item => setType(item.value)}
          activeColor={colors.surface}
          containerStyle={styles.dropdownContainer}
          itemTextStyle={styles.itemText}
        />

        <Text style={styles.label}>Severity Level</Text>
        <Dropdown
          style={styles.dropdown}
          placeholderStyle={styles.placeholderStyle}
          selectedTextStyle={styles.selectedTextStyle}
          data={SEVERITIES}
          labelField="label"
          valueField="value"
          value={severity}
          onChange={item => setSeverity(item.value)}
          activeColor={colors.surface}
          containerStyle={styles.dropdownContainer}
          itemTextStyle={styles.itemText}
        />

        <Text style={styles.label}>Photo (Optional)</Text>
        <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
          {image ? (
            <Image source={{ uri: image }} style={styles.previewImage} />
          ) : (
            <>
              <Camera color={colors.textSecondary} size={32} />
              <Text style={styles.imagePickerText}>Tap to upload a photo</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>Submit Report</Text>
        </TouchableOpacity>
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    padding: 16, 
    backgroundColor: colors.background,
    justifyContent: 'center'
  },
  card: {
    padding: 24,
  },
  title: { 
    color: colors.textPrimary, 
    fontSize: 24, 
    fontWeight: 'bold', 
    marginBottom: 8 
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: 24,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    padding: 12,
    backgroundColor: colors.surface,
    borderRadius: 8,
  },
  locationText: {
    color: colors.textPrimary,
    marginLeft: 8,
    fontSize: 14,
  },
  label: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
  },
  dropdown: {
    height: 50,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.surface,
  },
  dropdownContainer: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  itemText: {
    color: colors.textPrimary,
  },
  placeholderStyle: {
    color: colors.textSecondary,
    fontSize: 16,
  },
  selectedTextStyle: {
    color: colors.textPrimary,
    fontSize: 16,
  },
  imagePicker: {
    height: 120,
    borderColor: colors.border,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 32,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  imagePickerText: {
    color: colors.textSecondary,
    marginTop: 8,
    fontSize: 14,
  },
  submitButton: {
    backgroundColor: colors.accent,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  }
});
