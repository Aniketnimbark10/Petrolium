// src/screens/PumpReadingsScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  Alert,
  TextInput,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { PumpReading } from '../types/navigation';
import { SafeAreaView } from 'react-native-safe-area-context';
import { firestore } from '../services/firebase';

type PumpReadingsScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MainTabs'>;
};

const PumpReadingsScreen: React.FC<PumpReadingsScreenProps> = ({ navigation }) => {
  const [readings, setReadings] = useState<PumpReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPump, setSelectedPump] = useState('');
  const [readingData, setReadingData] = useState({
    openingReading: '',
    closingReading: '',
    fuelType: 'Petrol',
  });

  const pumps = ['P-01', 'P-02', 'P-03', 'P-04', 'P-05', 'P-06'];
  const [nozzles, setNozzles] = useState(['Petrol', 'Diesel', 'Power', 'Turbo', 'CNG']);
  const [manualNozzleInput, setManualNozzleInput] = useState('');

  useEffect(() => {
    const unsubscribe = firestore()
      .collection('pumpReadings')
      .orderBy('date', 'desc')
      .onSnapshot((snapshot) => {
        if (!snapshot) {
          setLoading(false);
          return;
        }
        const list: PumpReading[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          list.push({
            id: doc.id,
            pumpNumber: data.pumpNumber || '',
            fuelType: data.fuelType || 'Petrol',
            openingReading: Number(data.openingReading || 0),
            closingReading: Number(data.closingReading || 0),
            totalSales: Number(data.totalSales || 0),
            date: data.date || '',
            time: data.time || '',
            status: data.status || 'pending',
          });
        });
        setReadings(list);
        setLoading(false);
      }, (error) => {
        console.error('Error fetching pump readings:', error);
        setLoading(false);
      });

    return () => unsubscribe();
  }, []);

  const handleAddCustomNozzle = () => {
    if (!manualNozzleInput.trim()) {
      Alert.alert('Error', 'Please enter a nozzle name');
      return;
    }
    const newNozzleName = manualNozzleInput.trim();
    if (nozzles.includes(newNozzleName)) {
      setReadingData({ ...readingData, fuelType: newNozzleName });
      setManualNozzleInput('');
      return;
    }
    setNozzles([...nozzles, newNozzleName]);
    setReadingData({ ...readingData, fuelType: newNozzleName });
    setManualNozzleInput('');
    Alert.alert('Success', `Custom nozzle "${newNozzleName}" added successfully`);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const snap = await firestore().collection('pumpReadings').orderBy('date', 'desc').get();
      const list: PumpReading[] = [];
      snap.forEach((doc) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          pumpNumber: data.pumpNumber || '',
          fuelType: data.fuelType || 'Petrol',
          openingReading: Number(data.openingReading || 0),
          closingReading: Number(data.closingReading || 0),
          totalSales: Number(data.totalSales || 0),
          date: data.date || '',
          time: data.time || '',
          status: data.status || 'pending',
        });
      });
      setReadings(list);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddReading = async () => {
    if (!selectedPump || !readingData.openingReading || !readingData.closingReading) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    const opening = parseFloat(readingData.openingReading) || 0;
    const closing = parseFloat(readingData.closingReading) || 0;

    if (closing <= opening) {
      Alert.alert('Error', 'Closing reading must be greater than opening reading');
      return;
    }

    try {
      await firestore().collection('pumpReadings').add({
        pumpNumber: selectedPump,
        fuelType: readingData.fuelType,
        openingReading: opening,
        closingReading: closing,
        totalSales: closing - opening,
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        status: 'pending',
      });

      setModalVisible(false);
      setSelectedPump('');
      setReadingData({ openingReading: '', closingReading: '', fuelType: 'Petrol' });
      Alert.alert('Success', 'Pump reading added successfully');
    } catch (err) {
      Alert.alert('Error', 'Failed to add pump reading');
    }
  };

  const handleVerifyReading = (id: string) => {
    Alert.alert(
      'Verify Reading',
      'Are you sure you want to verify this reading?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Verify',
          onPress: async () => {
            try {
              await firestore().collection('pumpReadings').doc(id).update({ status: 'verified' });
              Alert.alert('Success', 'Reading verified successfully');
            } catch (err) {
              Alert.alert('Error', 'Failed to verify reading');
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'verified': return '#4caf50';
      case 'pending': return '#ff9800';
      case 'discrepancy': return '#f44336';
      default: return '#999';
    }
  };

  const renderReadingItem = ({ item }: { item: PumpReading }) => (
    <View style={styles.readingCard}>
      <View style={styles.readingHeader}>
        <View>
          <Text style={styles.pumpNumber}>{item.pumpNumber}</Text>
          <Text style={styles.fuelType}>{item.fuelType}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.readingDetails}>
        <View style={styles.readingRow}>
          <Text style={styles.readingLabel}>Opening:</Text>
          <Text style={styles.readingValue}>{item.openingReading.toLocaleString()}</Text>
        </View>
        <View style={styles.readingRow}>
          <Text style={styles.readingLabel}>Closing:</Text>
          <Text style={styles.readingValue}>{item.closingReading.toLocaleString()}</Text>
        </View>
        <View style={styles.readingRow}>
          <Text style={styles.readingLabel}>Sales:</Text>
          <Text style={[styles.readingValue, styles.salesValue]}>
            {item.totalSales.toLocaleString()} L
          </Text>
        </View>
      </View>

      <View style={styles.readingFooter}>
        <Text style={styles.readingTime}>{item.date} {item.time}</Text>
        {item.status === 'pending' && (
          <TouchableOpacity
            style={styles.verifyButton}
            onPress={() => handleVerifyReading(item.id)}
          >
            <Icon name="check-circle" size={20} color="#4caf50" />
            <Text style={styles.verifyButtonText}>Verify</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const activePumps = new Set(readings.map(r => r.pumpNumber)).size;
  const totalSalesVolume = readings.reduce((sum, r) => sum + r.totalSales, 0);
  const pendingReadingsCount = readings.filter(r => r.status === 'pending').length;

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1a237e" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading readings...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Pump Readings</Text>
          <Text style={styles.headerSubtitle}>Monitor fuel dispensing</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
          <Icon name="add" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsScroll}>
        <View style={styles.statsContainer}>
          <View style={styles.statsCard}>
            <Text style={styles.statsLabel}>Total Pumps</Text>
            <Text style={styles.statsValue}>6</Text>
          </View>
          <View style={styles.statsCard}>
            <Text style={styles.statsLabel}>Active Today</Text>
            <Text style={styles.statsValue}>{activePumps}</Text>
          </View>
          <View style={styles.statsCard}>
            <Text style={styles.statsLabel}>Total Sales</Text>
            <Text style={styles.statsValue}>{totalSalesVolume.toFixed(0)}L</Text>
          </View>
          <View style={styles.statsCard}>
            <Text style={styles.statsLabel}>Pending</Text>
            <Text style={styles.statsValue}>{pendingReadingsCount}</Text>
          </View>
        </View>
      </ScrollView>

      <FlatList
        data={readings}
        renderItem={renderReadingItem}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Pump Reading</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Select Pump</Text>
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

            <Text style={styles.modalLabel}>Nozzle Selection</Text>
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

            <Text style={styles.modalLabelSub}>Or Add Nozzle Manually</Text>
            <View style={styles.manualNozzleContainer}>
              <TextInput
                style={styles.manualNozzleInput}
                placeholder="Enter custom nozzle (e.g. Speed)"
                value={manualNozzleInput}
                onChangeText={setManualNozzleInput}
              />
              <TouchableOpacity style={styles.manualNozzleAddButton} onPress={handleAddCustomNozzle}>
                <Icon name="add" size={20} color="#ffffff" />
                <Text style={styles.manualNozzleAddText}>Add</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Opening Reading</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter opening reading"
              keyboardType="numeric"
              value={readingData.openingReading}
              onChangeText={(text) => setReadingData({ ...readingData, openingReading: text })}
            />

            <Text style={styles.modalLabel}>Closing Reading</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter closing reading"
              keyboardType="numeric"
              value={readingData.closingReading}
              onChangeText={(text) => setReadingData({ ...readingData, closingReading: text })}
            />

            <TouchableOpacity style={styles.submitButton} onPress={handleAddReading}>
              <Text style={styles.submitButtonText}>Add Reading</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    marginTop: 10
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  addButton: {
    backgroundColor: '#1a237e',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsScroll: {
    backgroundColor: '#ffffff',
    paddingVertical: 12,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
  },
  statsCard: {
    backgroundColor: '#f5f6fa',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 80,
  },
  statsLabel: {
    fontSize: 11,
    color: '#666',
  },
  statsValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a237e',
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  readingCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  readingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pumpNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  fuelType: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
  },
  readingDetails: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#f0f0f0',
    paddingVertical: 10,
  },
  readingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  readingLabel: {
    fontSize: 14,
    color: '#666',
  },
  readingValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  salesValue: {
    color: '#1a237e',
    fontWeight: 'bold',
  },
  readingFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  readingTime: {
    fontSize: 12,
    color: '#999',
  },
  verifyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  verifyButtonText: {
    fontSize: 12,
    color: '#4caf50',
    fontWeight: '500',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
    marginTop: 12,
  },
  pumpGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pumpButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    marginBottom: 4,
  },
  pumpButtonActive: {
    backgroundColor: '#1a237e',
  },
  pumpButtonText: {
    fontSize: 14,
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
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    marginBottom: 4,
  },
  nozzleButtonActive: {
    backgroundColor: '#1a237e',
  },
  nozzleText: {
    fontSize: 14,
    color: '#666',
  },
  nozzleTextActive: {
    color: '#ffffff',
  },
  modalLabelSub: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
    marginTop: 12,
  },
  manualNozzleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  manualNozzleInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#333',
  },
  manualNozzleAddButton: {
    backgroundColor: '#4caf50',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 4,
  },
  manualNozzleAddText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#333',
  },
  submitButton: {
    backgroundColor: '#1a237e',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default PumpReadingsScreen;