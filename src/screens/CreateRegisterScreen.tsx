// src/screens/CreateRegisterScreen.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { firestore } from '../services/firebase';

type CreateRegisterScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'CreateRegister'>;
};

const CreateRegisterScreen: React.FC<CreateRegisterScreenProps> = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [register, setRegister] = useState({
    date: new Date().toISOString().split('T')[0],
    shift: 'Morning',
    openingCash: '',
    openingReading: '',
    notes: '',
  });

  const [selectedShift, setSelectedShift] = useState('Morning');

  const shifts = ['Morning', 'Evening', 'Night', 'Full Day'];

  const handleSubmit = async () => {
    if (!register.openingCash) {
      Alert.alert('Error', 'Please enter opening cash amount');
      return;
    }

    Alert.alert(
      'Create Register',
      'Are you sure you want to create this register?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Create',
          onPress: async () => {
            setLoading(true);
            try {
              await firestore().collection('registers').add({
                date: register.date,
                shift: selectedShift,
                openingCash: parseFloat(register.openingCash) || 0,
                openingReading: parseFloat(register.openingReading) || 0,
                notes: register.notes,
                status: 'open',
                totalSales: 0,
                totalExpenses: 0,
                netCollection: 0,
                entries: 0,
              });
              Alert.alert('Success', 'Register created successfully');
              navigation.goBack();
            } catch (err) {
              Alert.alert('Error', 'Failed to create register');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };


  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#1a237e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Register</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.label}>Date</Text>
          <TouchableOpacity style={styles.dateInput}>
            <Text style={styles.dateText}>{register.date}</Text>
            <Icon name="calendar-today" size={24} color="#666" />
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Shift</Text>
          <View style={styles.shiftContainer}>
            {shifts.map((shift) => (
              <TouchableOpacity
                key={shift}
                style={[
                  styles.shiftButton,
                  selectedShift === shift && styles.shiftButtonActive,
                ]}
                onPress={() => setSelectedShift(shift)}
              >
                <Text
                  style={[
                    styles.shiftText,
                    selectedShift === shift && styles.shiftTextActive,
                  ]}
                >
                  {shift}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Opening Cash (₹)</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter opening cash amount"
            keyboardType="numeric"
            value={register.openingCash}
            onChangeText={(text) => setRegister({ ...register, openingCash: text })}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Opening Meter Reading</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter opening meter reading"
            keyboardType="numeric"
            value={register.openingReading}
            onChangeText={(text) => setRegister({ ...register, openingReading: text })}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Notes (Optional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Add any notes..."
            multiline
            numberOfLines={4}
            value={register.notes}
            onChangeText={(text) => setRegister({ ...register, notes: text })}
          />
        </View>

        <View style={styles.card}>
          <View style={styles.switchContainer}>
            <Text style={styles.switchLabel}>Auto-close at end of shift</Text>
            <Switch trackColor={{ false: '#ddd', true: '#1a237e' }} />
          </View>
        </View>

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>Create Register</Text>
        </TouchableOpacity>
      </ScrollView>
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
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    marginTop: 10
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  placeholder: {
    width: 32,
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
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  dateInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  dateText: {
    fontSize: 16,
    color: '#333',
  },
  shiftContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  shiftButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  shiftButtonActive: {
    backgroundColor: '#1a237e',
  },
  shiftText: {
    fontSize: 14,
    color: '#666',
  },
  shiftTextActive: {
    color: '#ffffff',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#333',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    fontSize: 14,
    color: '#333',
  },
  submitButton: {
    backgroundColor: '#1a237e',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 24,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
});

export default CreateRegisterScreen;