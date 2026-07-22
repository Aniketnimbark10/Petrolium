// src/screens/RegisterDetailScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
  Modal,
  TextInput,
  RefreshControl,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, RegisterEntry } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LineChart } from 'react-native-chart-kit';
import { SafeAreaView } from 'react-native-safe-area-context';
import { firestore } from '../services/firebase';

type RegisterDetailScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'RegisterDetail'>;
  route: any;
};

const RegisterDetailScreen: React.FC<RegisterDetailScreenProps> = ({ navigation, route }) => {
  const { registerId } = route.params;
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<RegisterEntry | null>(null);
  const [activeTab, setActiveTab] = useState('entries');
  const [loading, setLoading] = useState(true);

  const [register, setRegister] = useState<any>(null);
  const [entries, setEntries] = useState<RegisterEntry[]>([]);

  const [newEntry, setNewEntry] = useState({
    vehicleNumber: '',
    fuelType: 'Petrol',
    liters: '',
    amount: '',
    paymentMode: 'Cash',
  });

  const fuelTypes = ['Petrol', 'Diesel', 'CNG'];
  const paymentModes = ['Cash', 'UPI', 'Card', 'HP Pay', 'DT Plus', 'Credit'];
  const [filter, setFilter] = useState({
    fuelType: 'All',
    paymentMode: 'All',
    dateRange: 'Today',
  });

  useEffect(() => {
    // Listen to parent register doc
    const unsubRegister = firestore()
      .collection('registers')
      .doc(registerId)
      .onSnapshot((doc: any) => {
        if (doc && doc.exists) {
          setRegister({ id: doc.id, ...doc.data() });
        }
      });

    // Listen to entries sub-collection
    const unsubEntries = firestore()
      .collection('registers')
      .doc(registerId)
      .collection('entries')
      .onSnapshot((snapshot: any) => {
        if (!snapshot) return;
        const list: RegisterEntry[] = [];
        snapshot.forEach((doc: any) => {
          const data = doc.data();
          list.push({
            id: doc.id,
            time: data.time || '',
            vehicleNumber: data.vehicleNumber || '',
            fuelType: data.fuelType || 'Petrol',
            liters: Number(data.liters || 0),
            amount: Number(data.amount || 0),
            paymentMode: data.paymentMode || 'Cash',
          });
        });
        setEntries(list);
        setLoading(false);
      }, (error: any) => {
        console.error('Error fetching entries:', error);
        setLoading(false);
      });

    return () => {
      unsubRegister();
      unsubEntries();
    };
  }, [registerId]);

  const updateRegisterTotals = async (currentEntries: RegisterEntry[]) => {
    if (!register) return;
    const totalSales = currentEntries.reduce((sum, e) => sum + e.amount, 0);
    const totalExpenses = register.totalExpenses || 0;
    const netCollection = totalSales - totalExpenses;
    const closingCash = (register.openingCash || 0) + netCollection;
    const entriesCount = currentEntries.length;

    try {
      await firestore()
        .collection('registers')
        .doc(registerId)
        .update({
          totalSales,
          netCollection,
          closingCash,
          entries: entriesCount,
        });
    } catch (err) {
      console.error('Error updating register totals:', err);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const snap = await firestore()
        .collection('registers')
        .doc(registerId)
        .collection('entries')
        .get();
      const list: RegisterEntry[] = [];
      snap.forEach((doc: any) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          time: data.time || '',
          vehicleNumber: data.vehicleNumber || '',
          fuelType: data.fuelType || 'Petrol',
          liters: Number(data.liters || 0),
          amount: Number(data.amount || 0),
          paymentMode: data.paymentMode || 'Cash',
        });
      });
      setEntries(list);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddEntry = async () => {
    if (!newEntry.vehicleNumber || !newEntry.liters || !newEntry.amount) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    const entryData = {
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      vehicleNumber: newEntry.vehicleNumber,
      fuelType: newEntry.fuelType,
      liters: parseFloat(newEntry.liters) || 0,
      amount: parseFloat(newEntry.amount) || 0,
      paymentMode: newEntry.paymentMode,
    };

    try {
      const docRef = await firestore()
        .collection('registers')
        .doc(registerId)
        .collection('entries')
        .add(entryData);

      const tempEntry = { id: docRef.id, ...entryData } as RegisterEntry;
      await updateRegisterTotals([tempEntry, ...entries]);

      setModalVisible(false);
      setNewEntry({
        vehicleNumber: '',
        fuelType: 'Petrol',
        liters: '',
        amount: '',
        paymentMode: 'Cash',
      });
      Alert.alert('Success', 'Entry added successfully');
    } catch (err) {
      Alert.alert('Error', 'Failed to add entry');
    }
  };

  const handleDeleteEntry = (id: string) => {
    Alert.alert(
      'Delete Entry',
      'Are you sure you want to delete this entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await firestore()
                .collection('registers')
                .doc(registerId)
                .collection('entries')
                .doc(id)
                .delete();

              await updateRegisterTotals(entries.filter(e => e.id !== id));
              Alert.alert('Success', 'Entry deleted successfully');
            } catch (err) {
              Alert.alert('Error', 'Failed to delete entry');
            }
          },
        },
      ]
    );
  };

  const handleCloseRegister = () => {
    Alert.alert(
      'Close Register',
      'Are you sure you want to close this register?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Close',
          style: 'destructive',
          onPress: async () => {
            try {
              await firestore()
                .collection('registers')
                .doc(registerId)
                .update({ status: 'closed' });
              Alert.alert('Success', 'Register closed successfully');
              navigation.goBack();
            } catch (err) {
              Alert.alert('Error', 'Failed to close register');
            }
          },
        },
      ]
    );
  };

  const getPaymentModeIcon = (mode: string) => {
    switch (mode) {
      case 'Cash': return 'attach-money';
      case 'UPI': return 'payment';
      case 'Card': return 'credit-card';
      case 'HP Pay': return 'local-gas-station';
      case 'DT Plus': return 'star';
      case 'Credit': return 'people';
      default: return 'circle';
    }
  };

  const getPaymentModeColor = (mode: string) => {
    switch (mode) {
      case 'Cash': return '#4caf50';
      case 'UPI': return '#2196f3';
      case 'Card': return '#ff9800';
      case 'HP Pay': return '#e91e63';
      case 'DT Plus': return '#9c27b0';
      case 'Credit': return '#f44336';
      default: return '#999';
    }
  };

  const getFuelTypeColor = (type: string) => {
    switch (type) {
      case 'Petrol': return '#ff5722';
      case 'Diesel': return '#4caf50';
      case 'CNG': return '#2196f3';
      default: return '#999';
    }
  };

  const filteredEntries = entries.filter(entry => {
    if (filter.fuelType !== 'All' && entry.fuelType !== filter.fuelType) return false;
    if (filter.paymentMode !== 'All' && entry.paymentMode !== filter.paymentMode) return false;
    return true;
  });

  const renderEntryItem = ({ item }: { item: RegisterEntry }) => (
    <TouchableOpacity
      style={styles.entryItem}
      onPress={() => setSelectedEntry(item)}
      onLongPress={() => handleDeleteEntry(item.id)}
    >
      <View style={styles.entryHeader}>
        <View style={styles.entryVehicleContainer}>
          <Icon name="directions-car" size={20} color="#1a237e" />
          <Text style={styles.entryVehicle}>{item.vehicleNumber}</Text>
        </View>
        <View style={[styles.entryPaymentBadge, { backgroundColor: getPaymentModeColor(item.paymentMode) + '20' }]}>
          <Icon name={getPaymentModeIcon(item.paymentMode)} size={14} color={getPaymentModeColor(item.paymentMode)} />
          <Text style={[styles.entryPaymentText, { color: getPaymentModeColor(item.paymentMode) }]}>
            {item.paymentMode}
          </Text>
        </View>
      </View>

      <View style={styles.entryDetails}>
        <View style={styles.entryDetailItem}>
          <Text style={styles.entryDetailLabel}>Time</Text>
          <Text style={styles.entryDetailValue}>{item.time}</Text>
        </View>
        <View style={styles.entryDivider} />
        <View style={styles.entryDetailItem}>
          <Text style={styles.entryDetailLabel}>Fuel</Text>
          <Text style={[styles.entryDetailValue, { color: getFuelTypeColor(item.fuelType) }]}>
            {item.fuelType}
          </Text>
        </View>
        <View style={styles.entryDivider} />
        <View style={styles.entryDetailItem}>
          <Text style={styles.entryDetailLabel}>Liters</Text>
          <Text style={styles.entryDetailValue}>{item.liters}L</Text>
        </View>
        <View style={styles.entryDivider} />
        <View style={styles.entryDetailItem}>
          <Text style={styles.entryDetailLabel}>Amount</Text>
          <Text style={[styles.entryDetailValue, styles.entryAmount]}>
            ₹{item.amount.toLocaleString()}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderSummary = () => (
    <View style={styles.summaryContainer}>
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Sales Summary</Text>

        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Opening Cash</Text>
            <Text style={styles.summaryValue}>₹{register.openingCash.toLocaleString()}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Closing Cash</Text>
            <Text style={styles.summaryValue}>₹{register.closingCash.toLocaleString()}</Text>
          </View>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Total Sales</Text>
            <Text style={[styles.summaryValue, styles.salesValue]}>
              ₹{register.totalSales.toLocaleString()}
            </Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Total Expenses</Text>
            <Text style={[styles.summaryValue, styles.expenseValue]}>
              ₹{register.totalExpenses.toLocaleString()}
            </Text>
          </View>
        </View>

        <View style={styles.summaryTotal}>
          <Text style={styles.summaryTotalLabel}>Net Collection</Text>
          <Text style={styles.summaryTotalValue}>
            ₹{register.netCollection.toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Payment Mode Breakdown</Text>
        {['Cash', 'UPI', 'Card', 'HP Pay', 'DT Plus', 'Credit'].map((mode) => {
          const total = entries
            .filter(e => e.paymentMode === mode)
            .reduce((sum, e) => sum + e.amount, 0);

          if (total === 0) return null;

          const percentage = (total / register.totalSales) * 100;

          return (
            <View key={mode} style={styles.breakdownItem}>
              <View style={styles.breakdownLabel}>
                <View style={[styles.breakdownDot, { backgroundColor: getPaymentModeColor(mode) }]} />
                <Text style={styles.breakdownText}>{mode}</Text>
              </View>
              <View style={styles.breakdownBar}>
                <View
                  style={[
                    styles.breakdownFill,
                    {
                      width: `${percentage}%`,
                      backgroundColor: getPaymentModeColor(mode)
                    }
                  ]}
                />
              </View>
              <Text style={styles.breakdownAmount}>₹{total.toLocaleString()}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Fuel Type Breakdown</Text>
        {['Petrol', 'Diesel', 'CNG'].map((type) => {
          const total = entries
            .filter(e => e.fuelType === type)
            .reduce((sum, e) => sum + e.liters, 0);

          if (total === 0) return null;

          return (
            <View key={type} style={styles.breakdownItem}>
              <View style={styles.breakdownLabel}>
                <View style={[styles.breakdownDot, { backgroundColor: getFuelTypeColor(type) }]} />
                <Text style={styles.breakdownText}>{type}</Text>
              </View>
              <View style={styles.breakdownBar}>
                <View
                  style={[
                    styles.breakdownFill,
                    {
                      width: `${(total / entries.reduce((s, e) => s + e.liters, 0)) * 100}%`,
                      backgroundColor: getFuelTypeColor(type)
                    }
                  ]}
                />
              </View>
              <Text style={styles.breakdownAmount}>{total.toFixed(1)}L</Text>
            </View>
          );
        })}
      </View>

      {register.notes && (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Notes</Text>
          <Text style={styles.notesText}>{register.notes}</Text>
        </View>
      )}
    </View>
  );

  const renderAnalytics = () => {
    const hourlyData = Array(12).fill(0);
    const hours = ['6AM', '7AM', '8AM', '9AM', '10AM', '11AM', '12PM', '1PM', '2PM', '3PM', '4PM', '5PM'];

    entries.forEach(entry => {
      const hour = parseInt(entry.time.split(':')[0]);
      const index = hour >= 6 ? hour - 6 : 0;
      if (index < 12) hourlyData[index] += entry.amount;
    });

    const chartData = {
      labels: hours,
      datasets: [{ data: hourlyData }],
    };

    return (
      <View style={styles.analyticsContainer}>
        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>Hourly Sales Trend</Text>
          <LineChart
            data={chartData}
            width={Dimensions.get('window').width - 48}
            height={180}
            chartConfig={{
              backgroundColor: '#ffffff',
              backgroundGradientFrom: '#ffffff',
              backgroundGradientTo: '#ffffff',
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(26, 35, 126, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              style: { borderRadius: 16 },
            }}
            bezier
            style={styles.analyticsChart}
          />
        </View>

        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>Key Metrics</Text>
          <View style={styles.metricsGrid}>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>
                {entries.length}
              </Text>
              <Text style={styles.metricLabel}>Total Entries</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>
                {entries.reduce((s, e) => s + e.liters, 0).toFixed(1)}L
              </Text>
              <Text style={styles.metricLabel}>Total Liters</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>
                ₹{(register.totalSales / entries.length || 0).toFixed(0)}
              </Text>
              <Text style={styles.metricLabel}>Avg. Sale</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>
                {new Set(entries.map(e => e.vehicleNumber)).size}
              </Text>
              <Text style={styles.metricLabel}>Unique Vehicles</Text>
            </View>
          </View>
        </View>

        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>Top Customers</Text>
          {Object.entries(
            entries.reduce((acc: any, entry) => {
              acc[entry.vehicleNumber] = (acc[entry.vehicleNumber] || 0) + entry.amount;
              return acc;
            }, {})
          )
            .sort((a: any, b: any) => b[1] - a[1])
            .slice(0, 5)
            .map(([vehicle, amount]: [string, any], index) => (
              <View key={vehicle} style={styles.topCustomerItem}>
                <Text style={styles.topCustomerRank}>#{index + 1}</Text>
                <Text style={styles.topCustomerVehicle}>{vehicle}</Text>
                <Text style={styles.topCustomerAmount}>₹{amount.toLocaleString()}</Text>
              </View>
            ))}
        </View>
      </View>
    );
  };

  if (loading || !register) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]} edges={['top', 'bottom']}>
        <ActivityIndicator size="large" color="#1a237e" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading register details...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#1a237e" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Register Details</Text>
          <Text style={styles.headerSubtitle}>{register.date} - {register.shift} Shift</Text>
        </View>
        <TouchableOpacity
          style={[styles.closeRegisterButton, register.status === 'closed' && styles.closedButton]}
          onPress={handleCloseRegister}
          disabled={register.status === 'closed'}
        >
          <Icon
            name={register.status === 'open' ? 'lock-open' : 'lock'}
            size={20}
            color="#ffffff"
          />
          <Text style={styles.closeRegisterText}>
            {register.status === 'open' ? 'Close' : 'Closed'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsBar}>
        <View style={styles.statsBarItem}>
          <Text style={styles.statsBarLabel}>Entries</Text>
          <Text style={styles.statsBarValue}>{entries.length}</Text>
        </View>
        <View style={styles.statsBarDivider} />
        <View style={styles.statsBarItem}>
          <Text style={styles.statsBarLabel}>Sales</Text>
          <Text style={[styles.statsBarValue, { color: '#1a237e' }]}>
            ₹{register.totalSales.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statsBarDivider} />
        <View style={styles.statsBarItem}>
          <Text style={styles.statsBarLabel}>Net</Text>
          <Text style={[styles.statsBarValue, { color: '#4caf50' }]}>
            ₹{register.netCollection.toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={styles.tabContainer}>
        {['entries', 'summary', 'analytics'].map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tabButton,
              activeTab === tab && styles.tabButtonActive,
            ]}
            onPress={() => setActiveTab(tab)}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab && styles.tabTextActive,
              ]}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'entries' && (
        <>
          <View style={styles.filterBar}>
            <TouchableOpacity
              style={styles.filterButton}
              onPress={() => setFilterModalVisible(true)}
            >
              <Icon name="filter-list" size={20} color="#666" />
              <Text style={styles.filterButtonText}>Filter</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.addEntryButton}
              onPress={() => setModalVisible(true)}
            >
              <Icon name="add" size={20} color="#ffffff" />
              <Text style={styles.addEntryButtonText}>Add Entry</Text>
            </TouchableOpacity>
          </View>

          {filteredEntries.length === 0 ? (
            <View style={styles.emptyState}>
              <Icon name="receipt" size={64} color="#ddd" />
              <Text style={styles.emptyStateTitle}>No Entries Found</Text>
              <Text style={styles.emptyStateText}>
                {entries.length > 0 ? 'Try adjusting your filters' : 'Add your first entry'}
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredEntries}
              renderItem={renderEntryItem}
              keyExtractor={(item) => item.id}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
              }
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
            />
          )}
        </>
      )}

      {activeTab === 'summary' && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.summaryScroll}
        >
          {renderSummary()}
        </ScrollView>
      )}

      {activeTab === 'analytics' && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.analyticsScroll}
        >
          {renderAnalytics()}
        </ScrollView>
      )}

      {/* Add Entry Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Entry</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalLabel}>Vehicle Number</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter vehicle number"
                value={newEntry.vehicleNumber}
                onChangeText={(text) => setNewEntry({ ...newEntry, vehicleNumber: text })}
              />

              <Text style={styles.modalLabel}>Fuel Type</Text>
              <View style={styles.modalFuelContainer}>
                {fuelTypes.map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.modalFuelButton,
                      newEntry.fuelType === type && styles.modalFuelButtonActive,
                    ]}
                    onPress={() => setNewEntry({ ...newEntry, fuelType: type })}
                  >
                    <Text
                      style={[
                        styles.modalFuelText,
                        newEntry.fuelType === type && styles.modalFuelTextActive,
                      ]}
                    >
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.modalLabel}>Liters</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter liters"
                keyboardType="numeric"
                value={newEntry.liters}
                onChangeText={(text) => setNewEntry({ ...newEntry, liters: text })}
              />

              <Text style={styles.modalLabel}>Amount (₹)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter amount"
                keyboardType="numeric"
                value={newEntry.amount}
                onChangeText={(text) => setNewEntry({ ...newEntry, amount: text })}
              />

              <Text style={styles.modalLabel}>Payment Mode</Text>
              <View style={styles.modalPaymentContainer}>
                {paymentModes.map((mode) => (
                  <TouchableOpacity
                    key={mode}
                    style={[
                      styles.modalPaymentButton,
                      newEntry.paymentMode === mode && styles.modalPaymentButtonActive,
                    ]}
                    onPress={() => setNewEntry({ ...newEntry, paymentMode: mode })}
                  >
                    <Icon
                      name={getPaymentModeIcon(mode)}
                      size={16}
                      color={newEntry.paymentMode === mode ? '#ffffff' : getPaymentModeColor(mode)}
                    />
                    <Text
                      style={[
                        styles.modalPaymentText,
                        newEntry.paymentMode === mode && styles.modalPaymentTextActive,
                      ]}
                    >
                      {mode}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={styles.modalSubmitButton} onPress={handleAddEntry}>
                <Text style={styles.modalSubmitButtonText}>Add Entry</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Filter Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={filterModalVisible}
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Entries</Text>
              <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
                <Icon name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Fuel Type</Text>
            <View style={styles.modalFuelContainer}>
              {['All', ...fuelTypes].map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.modalFuelButton,
                    filter.fuelType === type && styles.modalFuelButtonActive,
                  ]}
                  onPress={() => setFilter({ ...filter, fuelType: type })}
                >
                  <Text
                    style={[
                      styles.modalFuelText,
                      filter.fuelType === type && styles.modalFuelTextActive,
                    ]}
                  >
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalLabel}>Payment Mode</Text>
            <View style={styles.modalPaymentContainer}>
              {['All', ...paymentModes].map((mode) => (
                <TouchableOpacity
                  key={mode}
                  style={[
                    styles.modalPaymentButton,
                    filter.paymentMode === mode && styles.modalPaymentButtonActive,
                  ]}
                  onPress={() => setFilter({ ...filter, paymentMode: mode })}
                >
                  <Text
                    style={[
                      styles.modalPaymentText,
                      filter.paymentMode === mode && styles.modalPaymentTextActive,
                    ]}
                  >
                    {mode}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.filterActions}>
              <TouchableOpacity
                style={[styles.filterActionButton, styles.clearFilterButton]}
                onPress={() => setFilter({ fuelType: 'All', paymentMode: 'All', dateRange: 'Today' })}
              >
                <Text style={styles.clearFilterText}>Clear All</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterActionButton, styles.applyFilterButton]}
                onPress={() => setFilterModalVisible(false)}
              >
                <Text style={styles.applyFilterText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Entry Detail Modal */}
      {selectedEntry && (
        <Modal
          animationType="slide"
          transparent={true}
          visible={!!selectedEntry}
          onRequestClose={() => setSelectedEntry(null)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Entry Details</Text>
                <TouchableOpacity onPress={() => setSelectedEntry(null)}>
                  <Icon name="close" size={24} color="#333" />
                </TouchableOpacity>
              </View>

              <View style={styles.detailModalContent}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Vehicle Number</Text>
                  <Text style={styles.detailValue}>{selectedEntry.vehicleNumber}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Fuel Type</Text>
                  <Text style={[styles.detailValue, { color: getFuelTypeColor(selectedEntry.fuelType) }]}>
                    {selectedEntry.fuelType}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Liters</Text>
                  <Text style={styles.detailValue}>{selectedEntry.liters}L</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Amount</Text>
                  <Text style={[styles.detailValue, styles.detailAmount]}>
                    ₹{selectedEntry.amount.toLocaleString()}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Payment Mode</Text>
                  <View style={styles.detailPaymentBadge}>
                    <Icon
                      name={getPaymentModeIcon(selectedEntry.paymentMode)}
                      size={16}
                      color={getPaymentModeColor(selectedEntry.paymentMode)}
                    />
                    <Text style={[styles.detailValue, { color: getPaymentModeColor(selectedEntry.paymentMode) }]}>
                      {selectedEntry.paymentMode}
                    </Text>
                  </View>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Time</Text>
                  <Text style={styles.detailValue}>{selectedEntry.time}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.modalSubmitButton, { backgroundColor: '#f44336' }]}
                onPress={() => {
                  setSelectedEntry(null);
                  handleDeleteEntry(selectedEntry.id);
                }}
              >
                <Icon name="delete" size={20} color="#ffffff" />
                <Text style={styles.modalSubmitButtonText}>Delete Entry</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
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
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  closeRegisterButton: {
    backgroundColor: '#ff9800',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  closedButton: {
    backgroundColor: '#4caf50',
  },
  closeRegisterText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  statsBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    marginTop: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  statsBarItem: {
    flex: 1,
    alignItems: 'center',
  },
  statsBarLabel: {
    fontSize: 11,
    color: '#666',
  },
  statsBarValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 2,
  },
  statsBarDivider: {
    width: 1,
    backgroundColor: '#f0f0f0',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabButtonActive: {
    backgroundColor: '#e8eaf6',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
  },
  tabTextActive: {
    color: '#1a237e',
    fontWeight: '600',
  },
  filterBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    marginTop: 4,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f5f6fa',
    borderRadius: 8,
  },
  filterButtonText: {
    fontSize: 14,
    color: '#666',
  },
  addEntryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a237e',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  addEntryButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  entryItem: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  entryVehicleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  entryVehicle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  entryPaymentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  entryPaymentText: {
    fontSize: 11,
    fontWeight: '500',
  },
  entryDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  entryDetailItem: {
    flex: 1,
    alignItems: 'center',
  },
  entryDetailLabel: {
    fontSize: 10,
    color: '#999',
  },
  entryDetailValue: {
    fontSize: 13,
    fontWeight: '500',
    color: '#333',
    marginTop: 2,
  },
  entryDivider: {
    width: 1,
    backgroundColor: '#f0f0f0',
  },
  entryAmount: {
    color: '#1a237e',
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  summaryScroll: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  summaryContainer: {
    gap: 12,
  },
  summaryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  summaryItem: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 11,
    color: '#666',
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginTop: 2,
  },
  salesValue: {
    color: '#1a237e',
  },
  expenseValue: {
    color: '#f44336',
  },
  summaryTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#e8eaf6',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  summaryTotalLabel: {
    fontSize: 14,
    color: '#666',
  },
  summaryTotalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  breakdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  breakdownLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 70,
    gap: 6,
  },
  breakdownDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  breakdownText: {
    fontSize: 12,
    color: '#666',
  },
  breakdownBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#f0f0f0',
    borderRadius: 3,
  },
  breakdownFill: {
    height: '100%',
    borderRadius: 3,
  },
  breakdownAmount: {
    fontSize: 12,
    fontWeight: '500',
    color: '#333',
    minWidth: 70,
    textAlign: 'right',
  },
  notesText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  analyticsScroll: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  analyticsContainer: {
    gap: 12,
  },
  analyticsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  analyticsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  analyticsChart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metricItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  metricLabel: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
  },
  topCustomerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    gap: 12,
  },
  topCustomerRank: {
    fontSize: 12,
    fontWeight: '600',
    color: '#999',
    minWidth: 30,
  },
  topCustomerVehicle: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  topCustomerAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a237e',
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
    maxHeight: '90%',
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
  modalInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#333',
  },
  modalFuelContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  modalFuelButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  modalFuelButtonActive: {
    backgroundColor: '#1a237e',
  },
  modalFuelText: {
    fontSize: 14,
    color: '#666',
  },
  modalFuelTextActive: {
    color: '#ffffff',
  },
  modalPaymentContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalPaymentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    gap: 4,
  },
  modalPaymentButtonActive: {
    backgroundColor: '#1a237e',
  },
  modalPaymentText: {
    fontSize: 12,
    color: '#666',
  },
  modalPaymentTextActive: {
    color: '#ffffff',
  },
  modalSubmitButton: {
    backgroundColor: '#1a237e',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 20,
    gap: 8,
  },
  modalSubmitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  filterActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  filterActionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  clearFilterButton: {
    backgroundColor: '#f5f6fa',
  },
  applyFilterButton: {
    backgroundColor: '#1a237e',
  },
  clearFilterText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '500',
  },
  applyFilterText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  detailModalContent: {
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  detailAmount: {
    color: '#1a237e',
    fontWeight: 'bold',
  },
  detailPaymentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});

export default RegisterDetailScreen;