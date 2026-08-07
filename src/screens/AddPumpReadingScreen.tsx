// src/screens/AddPumpReadingScreen.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  useColorScheme,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { showToast } from '../utils/toast';
import { addDocument } from '../services/firestoreService';

type AddPumpReadingScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'PumpReadingEntry'>;
};

const AddPumpReadingScreen: React.FC<AddPumpReadingScreenProps> = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [selectedPump, setSelectedPump] = useState('P-01');
  const [nozzles, setNozzles] = useState(['Petrol', 'Diesel', 'Power', 'Turbo', 'CNG']);
  const [manualNozzleInput, setManualNozzleInput] = useState('');
  const colorScheme = useColorScheme();
  const placeholderColor = colorScheme === 'dark' ? '#bbb' : '#666';
  const [readingData, setReadingData] = useState({
    openingReading: '',
    closingReading: '',
    fuelType: 'Petrol',
  });

  const pumps = ['P-01', 'P-02', 'P-03', 'P-04', 'P-05', 'P-06'];

  const handleAddCustomNozzle = () => {
    if (!manualNozzleInput.trim()) {
      showToast.error('Error', 'Please enter a nozzle name');
      return;
    }
    const newNozzleName = manualNozzleInput.trim();
    if (!nozzles.includes(newNozzleName)) {
      setNozzles([...nozzles, newNozzleName]);
    }
    setReadingData({ ...readingData, fuelType: newNozzleName });
    setManualNozzleInput('');
    showToast.success('Success', `Custom nozzle "${newNozzleName}" added`);
  };

  const handleAddReading = async () => {
    if (!selectedPump || !readingData.openingReading || !readingData.closingReading) {
      showToast.error('Error', 'Please fill all required fields');
      return;
    }

    const opening = parseFloat(readingData.openingReading) || 0;
    const closing = parseFloat(readingData.closingReading) || 0;

    if (closing <= opening) {
      showToast.error('Error', 'Closing reading must be greater than opening reading');
      return;
    }

    setLoading(true);
    try {
      await addDocument('pumpReadings', {
        pumpNumber: selectedPump,
        fuelType: readingData.fuelType,
        openingReading: opening,
        closingReading: closing,
        totalSales: closing - opening,
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        status: 'pending',
      });

      showToast.success('Success', 'Pump reading added successfully');
      navigation.goBack();
    } catch (err) {
      console.error(err);
      showToast.error('Error', 'Failed to add pump reading');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#1a237e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Pump Reading</Text>
        <View style={{ width: 28 }} />
      </View>

      <KeyboardAwareScrollView style={styles.content} showsVerticalScrollIndicator={false} enableOnAndroid={true} extraScrollHeight={200} keyboardShouldPersistTaps="handled">
        {/* Pump Selection */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Select Pump</Text>
          <View style={styles.pumpGrid}>
            {pumps.map((pump) => (
              <TouchableOpacity
                key={pump}
                style={[
                  styles.pumpButton,
                  selectedPump === pump && styles.pumpButtonActive,
                ]}
                onPress={() => setSelectedPump(pump)}
              >
                <Text style={[
                  styles.pumpButtonText,
                  selectedPump === pump && styles.pumpButtonTextActive,
                ]}>
                  {pump}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Nozzle Selection */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Nozzle Selection</Text>
          <View style={styles.nozzleGrid}>
            {nozzles.map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.nozzleButton,
                  readingData.fuelType === type && styles.nozzleButtonActive,
                ]}
                onPress={() => setReadingData({ ...readingData, fuelType: type })}
              >
                <Text style={[
                  styles.nozzleText,
                  readingData.fuelType === type && styles.nozzleTextActive,
                ]}>
                  {type}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.subLabel}>Or Add Nozzle Manually</Text>
          <View style={styles.manualNozzleContainer}>
            <TextInput
              style={styles.manualNozzleInput}
              placeholder="Enter custom nozzle (e.g. Speed)"
              placeholderTextColor={placeholderColor}
              value={manualNozzleInput}
              onChangeText={setManualNozzleInput}
            />
            <TouchableOpacity
              style={[
                styles.manualNozzleAddButton,
                !manualNozzleInput.trim() && styles.manualNozzleAddButtonDisabled,
              ]}
              onPress={handleAddCustomNozzle}
              disabled={!manualNozzleInput.trim()}
            >
              <Icon name="add" size={20} color="#ffffff" />
              <Text style={styles.manualNozzleAddText}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Readings Inputs */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Meter Readings</Text>

          <Text style={styles.inputLabel}>Opening Reading</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter opening reading"
            placeholderTextColor={placeholderColor}
            keyboardType="numeric"
            value={readingData.openingReading}
            onChangeText={(text) => setReadingData({ ...readingData, openingReading: text })}
          />

          <Text style={[styles.inputLabel, { marginTop: 12 }]}>Closing Reading</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter closing reading"
            placeholderTextColor={placeholderColor}
            keyboardType="numeric"
            value={readingData.closingReading}
            onChangeText={(text) => setReadingData({ ...readingData, closingReading: text })}
          />
        </View>

        <TouchableOpacity style={styles.submitButton} onPress={handleAddReading} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.submitButtonText}>Add Reading</Text>
          )}
        </TouchableOpacity>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    marginTop: 10,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1a237e',
    marginBottom: 12,
  },
  subLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
    marginTop: 12,
    marginBottom: 6,
  },
  pumpGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pumpButton: {
    width: '31%',
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  pumpButtonActive: {
    backgroundColor: '#1a237e',
  },
  pumpButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  pumpButtonTextActive: {
    color: '#ffffff',
  },
  nozzleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  nozzleButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  nozzleButtonActive: {
    backgroundColor: '#1a237e',
  },
  nozzleText: {
    fontSize: 13,
    color: '#666',
    fontWeight: '600',
  },
  nozzleTextActive: {
    color: '#ffffff',
  },
  manualNozzleContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  manualNozzleInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    backgroundColor: '#fafafa',
  },
  manualNozzleAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a237e',
    paddingHorizontal: 14,
    borderRadius: 8,
    gap: 4,
  },
  manualNozzleAddButtonDisabled: {
    backgroundColor: '#9e9e9e',
    opacity: 0.6,
  },
  manualNozzleAddText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#444',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d0d0d0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#333',
    backgroundColor: '#fafafa',
  },
  submitButton: {
    backgroundColor: '#1a237e',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 32,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: 'bold',
  },
});

export default AddPumpReadingScreen;
