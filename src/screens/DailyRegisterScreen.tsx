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
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';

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
  const [registers, setRegisters] = useState<RegisterSummary[]>([
    {
      id: '1',
      date: '2026-06-22',
      shift: 'Morning',
      totalSales: 65400,
      totalExpenses: 2800,
      netCollection: 62600,
      status: 'open',
      entries: 45,
    },
    {
      id: '2',
      date: '2026-06-21',
      shift: 'Evening',
      totalSales: 48750,
      totalExpenses: 2150,
      netCollection: 46600,
      status: 'closed',
      entries: 32,
    },
    {
      id: '3',
      date: '2026-06-20',
      shift: 'Full Day',
      totalSales: 114150,
      totalExpenses: 4950,
      netCollection: 109200,
      status: 'closed',
      entries: 77,
    },
  ]);

  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newRegister, setNewRegister] = useState({
    date: new Date().toISOString().split('T')[0],
    shift: 'Morning',
    openingCash: '',
  });

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 2000);
  };

  const handleCreateRegister = () => {
    navigation.navigate('CreateRegister');
  };

  const handleRegisterPress = (registerId: string) => {
    navigation.navigate('RegisterDetail', { registerId });
  };

  const handleCloseRegister = (registerId: string) => {
    Alert.alert(
      'Close Register',
      'Are you sure you want to close this register?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Close',
          style: 'destructive',
          onPress: () => {
            Alert.alert('Success', 'Register closed successfully');
          },
        },
      ]
    );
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
          <Text style={styles.summaryValue}>1</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Sales</Text>
          <Text style={styles.summaryValue}>₹1,14,150</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Collection</Text>
          <Text style={styles.summaryValue}>₹1,09,200</Text>
        </View>
      </View>

      <FlatList
        data={registers}
        renderItem={renderRegisterItem}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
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