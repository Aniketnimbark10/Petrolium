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
import { showToast } from '../utils/toast';
import { subscribeToUserCollection, addDocument, updateDocument } from '../services/firestoreService';

type PumpReadingsScreenProps = {
  navigation: any;
};

const PumpReadingsScreen: React.FC<PumpReadingsScreenProps> = ({ navigation }) => {
  const [readings, setReadings] = useState<PumpReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToUserCollection(
      'pumpReadings',
      (docs) => {
        const list: PumpReading[] = docs.map((data: any) => ({
          id: data.id,
          pumpNumber: data.pumpNumber || '',
          fuelType: data.fuelType || 'Petrol',
          openingReading: Number(data.openingReading || 0),
          closingReading: Number(data.closingReading || 0),
          totalSales: Number(data.totalSales || 0),
          date: data.date || '',
          time: data.time || '',
          status: data.status || 'pending',
        }));
        list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        setReadings(list);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching pump readings:', error);
        setLoading(false);
      }
    );

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const handleVerifyReading = async (id: string) => {
    try {
      await updateDocument('pumpReadings', id, { status: 'verified' });
      showToast.success('Success', 'Reading verified successfully');
    } catch (err) {
      showToast.error('Error', 'Failed to verify reading');
    }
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
        <TouchableOpacity style={styles.addButton} onPress={() => navigation.navigate('PumpReadingEntry')}>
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
        ListEmptyComponent={
          !loading ? (
            <View style={{ padding: 32, alignItems: 'center' }}>
              <Icon name="inbox" size={48} color="#ccc" />
              <Text style={{ color: '#666', marginTop: 8 }}>No pump readings available</Text>
            </View>
          ) : null
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />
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
    height: 80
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