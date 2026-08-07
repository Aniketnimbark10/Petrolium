// src/screens/DailyRegisterScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Dimensions,
  RefreshControl,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { firestore } from '../services/firebase';
import { showToast } from '../utils/toast';
import { useIsFocused } from '@react-navigation/native';
import { subscribeToUserCollection, updateDocument } from '../services/firestoreService';

type DailyRegisterScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MainTabs'>;
};

interface RegisterSummary {
  id: string;
  date: string;
  shift: string;
  totalSales: number;
  totalExpenses: number;
  netCollection: number;
  status: 'open' | 'closed';
  entries: number;
}

const DailyRegisterScreen: React.FC<DailyRegisterScreenProps> = ({ navigation }) => {
  const [registers, setRegisters] = useState<RegisterSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newRegister, setNewRegister] = useState({
    date: new Date().toISOString().split('T')[0],
    shift: 'Morning',
    openingCash: '',
  });

  const isFocused = useIsFocused();

  useEffect(() => {
    if (!isFocused) return;

    const unsubscribe = subscribeToUserCollection(
      'registers',
      (docs) => {
        const list: RegisterSummary[] = docs.map((data: any) => ({
          id: data.id,
          date: data.date || '',
          shift: data.shift || '',
          totalSales: Number(data.grandTotalSales || data.totalSales || 0),
          totalExpenses: Number(data.expensesBreakdown?.totalExpense || data.totalExpenses || 0),
          netCollection: Number(data.cashCalculation?.netCashInHand || data.netCollection || 0),
          status: data.status || 'open',
          entries: Number(data.creditEntries?.length || data.entries || 0),
        }));

        list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        setRegisters(list);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching registers:', error);
        setLoading(false);
      }
    );

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [isFocused]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const snap = await firestore().collection('registers').orderBy('date', 'desc').get();
      const list: RegisterSummary[] = [];
      snap.forEach((doc) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          date: data.date,
          shift: data.shift,
          totalSales: data.totalSales || 0,
          totalExpenses: data.totalExpenses || 0,
          netCollection: data.netCollection || 0,
          status: data.status || 'open',
          entries: data.entries || 0,
        });
      });
      setRegisters(list);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleCreateRegister = () => {
    navigation.navigate('CreateRegister');
  };

  const handleRegisterPress = (registerId: string) => {
    navigation.navigate('RegisterDetail', { registerId });
  };

  const handleCloseRegister = async (registerId: string) => {
    try {
      await updateDocument('registers', registerId, { status: 'closed' });
      showToast.success('Success', 'Register closed successfully');
    } catch (err) {
      showToast.error('Error', 'Failed to close register');
    }
  };

  const renderRegisterItem = ({ item }: { item: RegisterSummary }) => (
    <TouchableOpacity
      style={styles.registerCard}
      onPress={() => handleRegisterPress(item.id)}
    >
      <View style={styles.registerHeader}>
        <View>
          <Text style={styles.registerDate}>{item.date}</Text>
          <Text style={styles.registerShift}>{item.shift} Shift</Text>
        </View>
        <View style={[styles.statusBadge, 
          item.status === 'open' ? styles.statusOpen : styles.statusClosed
        ]}>
          <Text style={styles.statusText}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>
      
      <View style={styles.registerStats}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Sales</Text>
          <Text style={styles.statValue}>₹{item.totalSales.toLocaleString()}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Expenses</Text>
          <Text style={styles.statValue}>₹{item.totalExpenses.toLocaleString()}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Net</Text>
          <Text style={[styles.statValue, styles.netValue]}>
            ₹{item.netCollection.toLocaleString()}
          </Text>
        </View>
      </View>
      
      <View style={styles.registerFooter}>
        <Text style={styles.entryCount}>{item.entries} entries</Text>
        {item.status === 'open' && (
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => handleCloseRegister(item.id)}
          >
            <Text style={styles.closeButtonText}>Close Register</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );

  const openRegisters = registers.filter(r => r.status === 'open').length;
  const totalSales = registers.reduce((sum, r) => sum + r.totalSales, 0);
  const totalNet = registers.reduce((sum, r) => sum + r.netCollection, 0);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1a237e" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading registers...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Daily Registers</Text>
          <Text style={styles.headerSubtitle}>Manage daily transactions</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={handleCreateRegister}>
          <Icon name="add" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <View style={styles.filterContainer}>
        <TouchableOpacity style={styles.filterButton}>
          <Icon name="filter-list" size={20} color="#666" />
          <Text style={styles.filterText}>Filter</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.filterButton}>
          <Icon name="date-range" size={20} color="#666" />
          <Text style={styles.filterText}>Date Range</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.filterButton}>
          <Icon name="search" size={20} color="#666" />
          <Text style={styles.filterText}>Search</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryCards}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Open Registers</Text>
          <Text style={styles.summaryValue}>{openRegisters}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Sales</Text>
          <Text style={styles.summaryValue}>₹{totalSales.toLocaleString()}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Net</Text>
          <Text style={styles.summaryValue}>₹{totalNet.toLocaleString()}</Text>
        </View>
      </View>

      <FlatList
        data={registers}
        renderItem={renderRegisterItem}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={{ padding: 32, alignItems: 'center' }}>
              <Icon name="inbox" size={48} color="#ccc" />
              <Text style={{ color: '#666', marginTop: 8 }}>No registers available</Text>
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
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 4,
    gap: 12,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  filterText: {
    fontSize: 12,
    color: '#666',
  },
  summaryCards: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 12,
    gap: 8,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryLabel: {
    fontSize: 11,
    color: '#666',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a237e',
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  registerCard: {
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
  registerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  registerDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  registerShift: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusOpen: {
    backgroundColor: '#4caf50',
  },
  statusClosed: {
    backgroundColor: '#f44336',
  },
  statusText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
  },
  registerStats: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#f0f0f0',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
  },
  statValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginTop: 2,
  },
  netValue: {
    color: '#1a237e',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#f0f0f0',
  },
  registerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  entryCount: {
    fontSize: 12,
    color: '#666',
  },
  closeButton: {
    backgroundColor: '#ff9800',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  closeButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '500',
  },
});

export default DailyRegisterScreen;