// src/screens/CreditPartiesScreen.tsx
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
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, CreditParty } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { firestore } from '../services/firebase';
import { useIsFocused } from '@react-navigation/native';

type CreditPartiesScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'CreditParties'>;
};

const CreditPartiesScreen: React.FC<CreditPartiesScreenProps> = ({ navigation }) => {
  const [parties, setParties] = useState<CreditParty[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [transactionModalVisible, setTransactionModalVisible] = useState(false);
  const [selectedParty, setSelectedParty] = useState<CreditParty | null>(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const [activeTab, setActiveTab] = useState<'debtor' | 'creditor'>('debtor');
 
  const [newParty, setNewParty] = useState({
    name: '',
    phone: '',
    address: '',
    creditLimit: '',
    type: 'debtor' as 'debtor' | 'creditor',
  });
 
  const [transaction, setTransaction] = useState({
    amount: '',
    type: 'credit',
    note: '',
  });

  const isFocused = useIsFocused();

  useEffect(() => {
    if (!isFocused) return;

    const unsubscribe = firestore()
      .collection('creditParties')
      .orderBy('name', 'asc')
      .onSnapshot((snapshot) => {
        if (!snapshot) {
          setLoading(false);
          return;
        }
        const list: CreditParty[] = [];
        snapshot.forEach((doc: any) => {
          const data = doc.data();
          list.push({
            id: doc.id,
            name: data.name || '',
            phone: data.phone || '',
            address: data.address || '',
            totalCredit: Number(data.totalCredit || 0),
            totalPaid: Number(data.totalPaid || 0),
            balance: Number(data.balance || 0),
            status: data.status || 'active',
            type: data.type || 'debtor',
          });
        });
        setParties(list);
        setLoading(false);
      }, (err) => {
        console.error(err);
        setLoading(false);
      });

    return () => unsubscribe();
  }, [isFocused]);

  const handleOpenAddModal = () => {
    setNewParty({
      name: '',
      phone: '',
      address: '',
      creditLimit: '',
      type: activeTab,
    });
    setModalVisible(true);
  };

  const filterOptions = [
    { id: 'all', label: 'All' },
    { id: 'active', label: 'Active' },
    { id: 'inactive', label: 'Inactive' },
  ];

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const snap = await firestore().collection('creditParties').orderBy('name', 'asc').get();
      const list: CreditParty[] = [];
      snap.forEach((doc: any) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          name: data.name || '',
          phone: data.phone || '',
          address: data.address || '',
          totalCredit: Number(data.totalCredit || 0),
          totalPaid: Number(data.totalPaid || 0),
          balance: Number(data.balance || 0),
          status: data.status || 'active',
          type: data.type || 'debtor',
        });
      });
      setParties(list);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddParty = async () => {
    if (!newParty.name || !newParty.phone || !newParty.address) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }

    try {
      await firestore().collection('creditParties').add({
        name: newParty.name,
        phone: newParty.phone,
        address: newParty.address,
        creditLimit: parseFloat(newParty.creditLimit) || 0,
        type: newParty.type,
        totalCredit: 0,
        totalPaid: 0,
        balance: 0,
        status: 'active',
      });

      setModalVisible(false);
      setNewParty({
        name: '',
        phone: '',
        address: '',
        creditLimit: '',
        type: 'debtor',
      });
      Alert.alert('Success', `${newParty.type === 'debtor' ? 'Debtor' : 'Creditor'} added successfully`);
    } catch (err) {
      Alert.alert('Error', 'Failed to add party');
    }
  };

  const handleAddTransaction = () => {
    if (!selectedParty) return;
    if (!transaction.amount) {
      Alert.alert('Error', 'Please enter amount');
      return;
    }

    const amount = parseFloat(transaction.amount) || 0;
    let totalCredit = selectedParty.totalCredit || 0;
    let totalPaid = selectedParty.totalPaid || 0;
    let balance = selectedParty.balance || 0;

    if (transaction.type === 'credit') {
      totalCredit += amount;
      balance += amount;
    } else {
      totalPaid += amount;
      balance -= amount;
    }

    Alert.alert(
      'Add Transaction',
      'Are you sure you want to log this transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              await firestore().collection('creditParties').doc(selectedParty.id).update({
                totalCredit,
                totalPaid,
                balance,
              });

              setTransactionModalVisible(false);
              setTransaction({ amount: '', type: 'credit', note: '' });
              Alert.alert('Success', 'Transaction added successfully');
            } catch (err) {
              Alert.alert('Error', 'Failed to log transaction');
            }
          },
        },
      ]
    );
  };

  const handleToggleStatus = (party: CreditParty) => {
    const nextStatus = party.status === 'active' ? 'inactive' : 'active';
    Alert.alert(
      `${party.status === 'active' ? 'Deactivate' : 'Activate'} Party`,
      `Are you sure you want to ${party.status === 'active' ? 'deactivate' : 'activate'} ${party.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              await firestore().collection('creditParties').doc(party.id).update({
                status: nextStatus,
              });
              Alert.alert('Success', `Party ${party.status === 'active' ? 'deactivated' : 'activated'} successfully`);
            } catch (err) {
              Alert.alert('Error', 'Failed to update party status');
            }
          },
        },
      ]
    );
  };

  const handleDeleteParty = (id: string) => {
    Alert.alert(
      'Delete Party',
      'Are you sure you want to delete this party?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await firestore().collection('creditParties').doc(id).delete();
              Alert.alert('Success', 'Party deleted successfully');
            } catch (err) {
              Alert.alert('Error', 'Failed to delete party');
            }
          },
        },
      ]
    );
  };

  const tabParties = parties.filter(p => (p.type || 'debtor') === activeTab);

  const filteredParties = tabParties.filter(p => {
    if (activeFilter === 'all') return true;
    return p.status === activeFilter;
  });

  const totalBalance = tabParties.reduce((sum, p) => sum + p.balance, 0);
  const activeParties = tabParties.filter(p => p.status === 'active').length;

  const renderPartyItem = ({ item }: { item: CreditParty }) => (
    <TouchableOpacity
      style={styles.partyCard}
      onPress={() => {
        setSelectedParty(item);
        setTransactionModalVisible(true);
      }}
      onLongPress={() => handleDeleteParty(item.id)}
    >
      <View style={styles.partyHeader}>
        <View style={styles.partyInfo}>
          <View style={styles.partyAvatar}>
            <Text style={styles.partyAvatarText}>{item.name.charAt(0)}</Text>
          </View>
          <View>
            <Text style={styles.partyName}>{item.name}</Text>
            <View style={styles.partyPhoneContainer}>
              <Icon name="phone" size={14} color="#666" />
              <Text style={styles.partyPhone}>{item.phone}</Text>
            </View>
          </View>
        </View>
        <View style={[
          styles.partyStatus,
          item.status === 'active' ? styles.statusActive : styles.statusInactive
        ]}>
          <Text style={styles.partyStatusText}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.partyDetails}>
        <View style={styles.partyDetailItem}>
          <Text style={styles.partyDetailLabel}>
            {activeTab === 'debtor' ? 'Total Credit' : 'Total Purchased'}
          </Text>
          <Text style={styles.partyDetailValue}>₹{item.totalCredit.toLocaleString()}</Text>
        </View>
        <View style={styles.partyDetailDivider} />
        <View style={styles.partyDetailItem}>
          <Text style={styles.partyDetailLabel}>Total Paid</Text>
          <Text style={[styles.partyDetailValue, { color: '#4caf50' }]}>
            ₹{item.totalPaid.toLocaleString()}
          </Text>
        </View>
        <View style={styles.partyDetailDivider} />
        <View style={styles.partyDetailItem}>
          <Text style={styles.partyDetailLabel}>
            {activeTab === 'debtor' ? 'Balance Due' : 'Balance Payable'}
          </Text>
          <Text style={[
            styles.partyDetailValue,
            item.balance > 0 ? { color: '#f44336' } : { color: '#4caf50' }
          ]}>
            ₹{item.balance.toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={styles.partyAddress}>
        <Icon name="location-on" size={14} color="#666" />
        <Text style={styles.partyAddressText}>{item.address}</Text>
      </View>

      <TouchableOpacity
        style={styles.toggleButton}
        onPress={() => handleToggleStatus(item)}
      >
        <Icon
          name={item.status === 'active' ? 'block' : 'check-circle'}
          size={16}
          color={item.status === 'active' ? '#f44336' : '#4caf50'}
        />
        <Text style={[
          styles.toggleButtonText,
          item.status === 'active' ? styles.toggleInactive : styles.toggleActive
        ]}>
          {item.status === 'active' ? 'Deactivate' : 'Activate'}
        </Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1a237e" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading credit parties...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#1a237e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Credit Parties</Text>
        <TouchableOpacity style={styles.addButton} onPress={handleOpenAddModal}>
          <Icon name="add" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Debtors vs Creditors Tab Selector */}
      <View style={styles.partyTabContainer}>
        <TouchableOpacity
          style={[styles.partyTabButton, activeTab === 'debtor' && styles.partyTabButtonActive]}
          onPress={() => setActiveTab('debtor')}
        >
          <Icon name="people" size={20} color={activeTab === 'debtor' ? '#1a237e' : '#666'} />
          <Text style={[styles.partyTabText, activeTab === 'debtor' && styles.partyTabTextActive]}>
            Debtors (Customers)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.partyTabButton, activeTab === 'creditor' && styles.partyTabButtonActive]}
          onPress={() => setActiveTab('creditor')}
        >
          <Icon name="business" size={20} color={activeTab === 'creditor' ? '#1a237e' : '#666'} />
          <Text style={[styles.partyTabText, activeTab === 'creditor' && styles.partyTabTextActive]}>
            Creditors (Suppliers)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>
            {activeTab === 'debtor' ? 'Total Customers' : 'Total Suppliers'}
          </Text>
          <Text style={styles.summaryValue}>{tabParties.length}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Active</Text>
          <Text style={[styles.summaryValue, { color: '#4caf50' }]}>{activeParties}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>
            {activeTab === 'debtor' ? 'Receivable' : 'Payable'}
          </Text>
          <Text style={[
            styles.summaryValue,
            totalBalance > 0 ? { color: '#f44336' } : { color: '#4caf50' }
          ]}>
            ₹{totalBalance.toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={styles.filterContainer}>
        {filterOptions.map((filter) => (
          <TouchableOpacity
            key={filter.id}
            style={[
              styles.filterButton,
              activeFilter === filter.id && styles.filterButtonActive,
            ]}
            onPress={() => setActiveFilter(filter.id)}
          >
            <Text
              style={[
                styles.filterText,
                activeFilter === filter.id && styles.filterTextActive,
              ]}
            >
              {filter.label}
            </Text>
            {filter.id !== 'all' && (
              <View style={[
                styles.filterCount,
                { backgroundColor: filter.id === 'active' ? '#4caf50' : '#f44336' }
              ]}>
                <Text style={styles.filterCountText}>
                  {tabParties.filter(p => p.status === filter.id).length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filteredParties}
        renderItem={renderPartyItem}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="people-outline" size={64} color="#ddd" />
            <Text style={styles.emptyStateTitle}>No Credit Parties</Text>
            <Text style={styles.emptyStateText}>
              Add a credit party by tapping the + button
            </Text>
          </View>
        }
      />

      {/* Add Party Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {newParty.type === 'debtor' ? 'Add Debtor' : 'Add Creditor'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalLabel}>Party Type</Text>
              <View style={styles.partyTypeSelector}>
                <TouchableOpacity
                  style={[styles.partyTypeButton, newParty.type === 'debtor' && styles.partyTypeButtonActive]}
                  onPress={() => setNewParty({ ...newParty, type: 'debtor' })}
                >
                  <Text style={[styles.partyTypeText, newParty.type === 'debtor' && styles.partyTypeTextActive]}>
                    Debtor (Customer)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.partyTypeButton, newParty.type === 'creditor' && styles.partyTypeButtonActive]}
                  onPress={() => setNewParty({ ...newParty, type: 'creditor' })}
                >
                  <Text style={[styles.partyTypeText, newParty.type === 'creditor' && styles.partyTypeTextActive]}>
                    Creditor (Supplier)
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.modalLabel}>Party Name</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter party name"
                value={newParty.name}
                onChangeText={(text) => setNewParty({ ...newParty, name: text })}
              />

              <Text style={styles.modalLabel}>Phone Number</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter phone number"
                keyboardType="phone-pad"
                maxLength={10}
                value={newParty.phone}
                onChangeText={(text) => setNewParty({ ...newParty, phone: text })}
              />

              <Text style={styles.modalLabel}>Address</Text>
              <TextInput
                style={[styles.modalInput, styles.textArea]}
                placeholder="Enter address"
                multiline
                numberOfLines={3}
                value={newParty.address}
                onChangeText={(text) => setNewParty({ ...newParty, address: text })}
              />

              <Text style={styles.modalLabel}>Credit Limit (Optional)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter credit limit"
                keyboardType="numeric"
                value={newParty.creditLimit}
                onChangeText={(text) => setNewParty({ ...newParty, creditLimit: text })}
              />

              <TouchableOpacity style={styles.submitButton} onPress={handleAddParty}>
                <Text style={styles.submitButtonText}>Add Credit Party</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Transaction Modal */}
      {selectedParty && (
        <Modal
          animationType="slide"
          transparent={true}
          visible={transactionModalVisible}
          onRequestClose={() => {
            setTransactionModalVisible(false);
            setSelectedParty(null);
          }}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {selectedParty.name}
                </Text>
                <TouchableOpacity onPress={() => {
                  setTransactionModalVisible(false);
                  setSelectedParty(null);
                }}>
                  <Icon name="close" size={24} color="#333" />
                </TouchableOpacity>
              </View>

              <View style={styles.partyBalanceDisplay}>
                <Text style={styles.balanceLabel}>Current Balance</Text>
                <Text style={[
                  styles.balanceAmount,
                  selectedParty.balance > 0 ? { color: '#f44336' } : { color: '#4caf50' }
                ]}>
                  ₹{selectedParty.balance.toLocaleString()}
                </Text>
              </View>

              <Text style={styles.modalLabel}>Transaction Type</Text>
              <View style={styles.typeContainer}>
                <TouchableOpacity
                  style={[
                    styles.typeButton,
                    transaction.type === 'credit' && styles.typeButtonActive,
                    styles.creditType,
                  ]}
                  onPress={() => setTransaction({ ...transaction, type: 'credit' })}
                >
                  <Icon
                    name="add"
                    size={24}
                    color={transaction.type === 'credit' ? '#ffffff' : '#4caf50'}
                  />
                  <Text
                    style={[
                      styles.typeText,
                      transaction.type === 'credit' && styles.typeTextActive,
                    ]}
                  >
                    Credit
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.typeButton,
                    transaction.type === 'payment' && styles.typeButtonActive,
                    styles.paymentType,
                  ]}
                  onPress={() => setTransaction({ ...transaction, type: 'payment' })}
                >
                  <Icon
                    name="remove"
                    size={24}
                    color={transaction.type === 'payment' ? '#ffffff' : '#f44336'}
                  />
                  <Text
                    style={[
                      styles.typeText,
                      transaction.type === 'payment' && styles.typeTextActive,
                    ]}
                  >
                    Payment
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.modalLabel}>Amount (₹)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter amount"
                keyboardType="numeric"
                value={transaction.amount}
                onChangeText={(text) => setTransaction({ ...transaction, amount: text })}
              />

              <Text style={styles.modalLabel}>Note (Optional)</Text>
              <TextInput
                style={[styles.modalInput]}
                placeholder="Enter note"
                value={transaction.note}
                onChangeText={(text) => setTransaction({ ...transaction, note: text })}
              />

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  transaction.type === 'credit' ? styles.creditSubmit : styles.paymentSubmit
                ]}
                onPress={handleAddTransaction}
              >
                <Text style={styles.submitButtonText}>
                  Add {transaction.type === 'credit' ? 'Credit' : 'Payment'}
                </Text>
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  addButton: {
    backgroundColor: '#1a237e',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    paddingVertical: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryCard: {
    flex: 1,
    alignItems: 'center',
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
  summaryDivider: {
    width: 1,
    backgroundColor: '#e0e0e0',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    marginTop: 4,
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    marginHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#f5f6fa',
    gap: 4,
  },
  filterButtonActive: {
    backgroundColor: '#e8eaf6',
  },
  filterText: {
    fontSize: 12,
    color: '#666',
  },
  filterTextActive: {
    color: '#1a237e',
    fontWeight: '600',
  },
  filterCount: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  filterCountText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  partyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  partyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  partyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  partyAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1a237e',
    justifyContent: 'center',
    alignItems: 'center',
  },
  partyAvatarText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  partyName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  partyPhoneContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  partyPhone: {
    fontSize: 12,
    color: '#666',
  },
  partyStatus: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: '#e8f5e9',
  },
  statusInactive: {
    backgroundColor: '#ffebee',
  },
  partyStatusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#333',
  },
  partyDetails: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#f0f0f0',
    paddingVertical: 10,
    marginBottom: 10,
  },
  partyDetailItem: {
    flex: 1,
    alignItems: 'center',
  },
  partyDetailLabel: {
    fontSize: 10,
    color: '#999',
  },
  partyDetailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginTop: 2,
  },
  partyDetailDivider: {
    width: 1,
    backgroundColor: '#f0f0f0',
  },
  partyAddress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  partyAddressText: {
    fontSize: 12,
    color: '#666',
    flex: 1,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#f5f6fa',
    gap: 6,
  },
  toggleButtonText: {
    fontSize: 12,
    fontWeight: '500',
  },
  toggleInactive: {
    color: '#f44336',
  },
  toggleActive: {
    color: '#4caf50',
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
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  submitButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  creditSubmit: {
    backgroundColor: '#4caf50',
  },
  paymentSubmit: {
    backgroundColor: '#2196f3',
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  partyBalanceDisplay: {
    alignItems: 'center',
    paddingVertical: 16,
    backgroundColor: '#f5f6fa',
    borderRadius: 12,
    marginBottom: 16,
  },
  balanceLabel: {
    fontSize: 12,
    color: '#666',
  },
  balanceAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 4,
  },
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
    borderWidth: 2,
  },
  typeButtonActive: {
    borderColor: '#1a237e',
  },
  creditType: {
    borderColor: '#4caf50',
    backgroundColor: '#e8f5e9',
  },
  paymentType: {
    borderColor: '#2196f3',
    backgroundColor: '#e3f2fd',
  },
  typeText: {
    fontSize: 14,
    fontWeight: '500',
  },
  typeTextActive: {
    color: '#1a237e',
  },
  partyTabContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 8,
    paddingVertical: 8,
    marginTop: 4,
  },
  partyTabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  partyTabButtonActive: {
    backgroundColor: '#e8eaf6',
  },
  partyTabText: {
    fontSize: 12,
    color: '#666',
  },
  partyTabTextActive: {
    color: '#1a237e',
    fontWeight: '600',
  },
  partyTypeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  partyTypeButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  partyTypeButtonActive: {
    backgroundColor: '#1a237e',
  },
  partyTypeText: {
    fontSize: 14,
    color: '#666',
  },
  partyTypeTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
});

export default CreditPartiesScreen;