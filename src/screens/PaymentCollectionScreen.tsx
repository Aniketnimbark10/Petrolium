// src/screens/PaymentCollectionScreen.tsx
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
import { RootStackParamList, PaymentCollection } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { firestore } from '../services/firebase';
import { useIsFocused } from '@react-navigation/native';

type PaymentCollectionScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'PaymentCollection'>;
};

const PaymentCollectionScreen: React.FC<PaymentCollectionScreenProps> = ({ navigation }) => {
  const [payments, setPayments] = useState<PaymentCollection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentCollection | null>(null);
  const [activeFilter, setActiveFilter] = useState('all'); // all, pending, collected, verified

  const [newPayment, setNewPayment] = useState({
    amount: '',
    mode: 'Cash',
    reference: '',
    collectedBy: 'Rahul Sharma',
  });

  const paymentModes = ['Cash', 'UPI', 'Card', 'HP Pay', 'DT Plus'];
  const filterOptions = [
    { id: 'all', label: 'All' },
    { id: 'pending', label: 'Pending' },
    { id: 'collected', label: 'Collected' },
    { id: 'verified', label: 'Verified' },
  ];

  const isFocused = useIsFocused();

  useEffect(() => {
    if (!isFocused) return;

    const unsubscribe = firestore()
      .collection('paymentCollections')
      .orderBy('date', 'desc')
      .onSnapshot((snapshot) => {
        if (!snapshot) {
          setLoading(false);
          return;
        }
        const list: PaymentCollection[] = [];
        snapshot.forEach((doc: any) => {
          const data = doc.data();
          list.push({
            id: doc.id,
            date: data.date || '',
            time: data.time || '',
            amount: Number(data.amount || 0),
            mode: data.mode || 'Cash',
            reference: data.reference || '',
            collectedBy: data.collectedBy || '',
            status: data.status || 'pending',
          });
        });
        setPayments(list);
        setLoading(false);
      }, (err) => {
        console.error(err);
        setLoading(false);
      });

    return () => unsubscribe();
  }, [isFocused]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const snap = await firestore().collection('paymentCollections').orderBy('date', 'desc').get();
      const list: PaymentCollection[] = [];
      snap.forEach((doc: any) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          date: data.date || '',
          time: data.time || '',
          amount: Number(data.amount || 0),
          mode: data.mode || 'Cash',
          reference: data.reference || '',
          collectedBy: data.collectedBy || '',
          status: data.status || 'pending',
        });
      });
      setPayments(list);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddPayment = async () => {
    if (!newPayment.amount || !newPayment.collectedBy) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }

    try {
      await firestore().collection('paymentCollections').add({
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        amount: parseFloat(newPayment.amount) || 0,
        mode: newPayment.mode,
        reference: newPayment.reference || `PAY-${Date.now()}`,
        collectedBy: newPayment.collectedBy,
        status: 'collected', // default status on manual add is collected
      });

      setModalVisible(false);
      setNewPayment({ amount: '', mode: 'Cash', reference: '', collectedBy: 'Rahul Sharma' });
      Alert.alert('Success', 'Payment collected successfully');
    } catch (err) {
      Alert.alert('Error', 'Failed to add payment collection');
    }
  };

  const handleVerifyPayment = (id: string) => {
    Alert.alert(
      'Verify Payment',
      'Are you sure you want to verify this payment?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Verify',
          onPress: async () => {
            try {
              await firestore().collection('paymentCollections').doc(id).update({ status: 'verified' });
              Alert.alert('Success', 'Payment verified successfully');
            } catch (err) {
              Alert.alert('Error', 'Failed to verify payment');
            }
          },
        },
      ]
    );
  };

  const handleDeletePayment = (id: string) => {
    Alert.alert(
      'Delete Payment',
      'Are you sure you want to delete this payment?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await firestore().collection('paymentCollections').doc(id).delete();
              Alert.alert('Success', 'Payment deleted successfully');
            } catch (err) {
              Alert.alert('Error', 'Failed to delete payment');
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'verified': return '#4caf50';
      case 'collected': return '#2196f3';
      case 'pending': return '#ff9800';
      default: return '#999';
    }
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'verified': return 'check-circle';
      case 'collected': return 'check-circle';
      case 'pending': return 'pending';
      default: return 'help';
    }
  };

  const getModeIcon = (mode: string) => {
    switch(mode) {
      case 'Cash': return 'attach-money';
      case 'UPI': return 'payment';
      case 'Card': return 'credit-card';
      case 'HP Pay': return 'local-gas-station';
      case 'DT Plus': return 'star';
      default: return 'circle';
    }
  };

  const filteredPayments = payments.filter(p => {
    if (activeFilter === 'all') return true;
    return p.status === activeFilter;
  });

  const totalCollected = payments
    .filter(p => p.status === 'collected' || p.status === 'verified')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalPending = payments
    .filter(p => p.status === 'pending')
    .reduce((sum, p) => sum + p.amount, 0);

  const renderPaymentItem = ({ item }: { item: PaymentCollection }) => (
    <TouchableOpacity
      style={styles.paymentCard}
      onPress={() => setSelectedPayment(item)}
      onLongPress={() => handleDeletePayment(item.id)}
    >
      <View style={styles.paymentHeader}>
        <View style={styles.paymentLeft}>
          <View style={[styles.paymentModeIcon, { backgroundColor: getStatusColor(item.status) + '20' }]}>
            <Icon name={getModeIcon(item.mode)} size={20} color={getStatusColor(item.status)} />
          </View>
          <View>
            <Text style={styles.paymentAmount}>₹{item.amount.toLocaleString()}</Text>
            <Text style={styles.paymentMode}>{item.mode}</Text>
          </View>
        </View>
        <View style={[styles.paymentStatus, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Icon name={getStatusIcon(item.status)} size={14} color={getStatusColor(item.status)} />
          <Text style={[styles.paymentStatusText, { color: getStatusColor(item.status) }]}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.paymentDetails}>
        <View style={styles.paymentDetail}>
          <Icon name="person" size={16} color="#666" />
          <Text style={styles.paymentDetailText}>Collected by: {item.collectedBy}</Text>
        </View>
        <View style={styles.paymentDetail}>
          <Icon name="receipt" size={16} color="#666" />
          <Text style={styles.paymentDetailText}>Ref: {item.reference}</Text>
        </View>
        <View style={styles.paymentDetail}>
          <Icon name="calendar-today" size={16} color="#666" />
          <Text style={styles.paymentDetailText}>{item.date} at {item.time}</Text>
        </View>
      </View>

      {item.status === 'pending' && (
        <TouchableOpacity
          style={styles.verifyButton}
          onPress={() => handleVerifyPayment(item.id)}
        >
          <Icon name="verified" size={20} color="#ffffff" />
          <Text style={styles.verifyButtonText}>Verify Payment</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1a237e" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading collections...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#1a237e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment Collection</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
          <Icon name="add" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Collected</Text>
          <Text style={[styles.summaryValue, { color: '#4caf50' }]}>
            ₹{totalCollected.toLocaleString()}
          </Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Pending</Text>
          <Text style={[styles.summaryValue, { color: '#ff9800' }]}>
            ₹{totalPending.toLocaleString()}
          </Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total</Text>
          <Text style={[styles.summaryValue, { color: '#1a237e' }]}>
            ₹{(totalCollected + totalPending).toLocaleString()}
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
                { backgroundColor: getStatusColor(filter.id) }
              ]}>
                <Text style={styles.filterCountText}>
                  {payments.filter(p => p.status === filter.id).length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filteredPayments}
        renderItem={renderPaymentItem}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="payment" size={64} color="#ddd" />
            <Text style={styles.emptyStateTitle}>No Payments Found</Text>
            <Text style={styles.emptyStateText}>
              Start collecting payments by tapping the + button
            </Text>
          </View>
        }
      />

      {/* Add Payment Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Collect Payment</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalLabel}>Amount (₹)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter amount"
                keyboardType="numeric"
                value={newPayment.amount}
                onChangeText={(text) => setNewPayment({ ...newPayment, amount: text })}
              />

              <Text style={styles.modalLabel}>Payment Mode</Text>
              <View style={styles.modeGrid}>
                {paymentModes.map((mode) => (
                  <TouchableOpacity
                    key={mode}
                    style={[
                      styles.modeButton,
                      newPayment.mode === mode && styles.modeButtonActive,
                    ]}
                    onPress={() => setNewPayment({ ...newPayment, mode })}
                  >
                    <Icon 
                      name={getModeIcon(mode)} 
                      size={20} 
                      color={newPayment.mode === mode ? '#ffffff' : '#666'} 
                    />
                    <Text
                      style={[
                        styles.modeText,
                        newPayment.mode === mode && styles.modeTextActive,
                      ]}
                    >
                      {mode}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.modalLabel}>Reference (Optional)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter reference number"
                value={newPayment.reference}
                onChangeText={(text) => setNewPayment({ ...newPayment, reference: text })}
              />

              <Text style={styles.modalLabel}>Collected By</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter collector name"
                value={newPayment.collectedBy}
                onChangeText={(text) => setNewPayment({ ...newPayment, collectedBy: text })}
              />

              <TouchableOpacity style={styles.submitButton} onPress={handleAddPayment}>
                <Text style={styles.submitButtonText}>Collect Payment</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Payment Detail Modal */}
      {selectedPayment && (
        <Modal
          animationType="slide"
          transparent={true}
          visible={!!selectedPayment}
          onRequestClose={() => setSelectedPayment(null)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Payment Details</Text>
                <TouchableOpacity onPress={() => setSelectedPayment(null)}>
                  <Icon name="close" size={24} color="#333" />
                </TouchableOpacity>
              </View>

              <View style={styles.detailContainer}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Amount</Text>
                  <Text style={styles.detailValue}>₹{selectedPayment.amount.toLocaleString()}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Mode</Text>
                  <Text style={styles.detailValue}>{selectedPayment.mode}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Reference</Text>
                  <Text style={styles.detailValue}>{selectedPayment.reference}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Collected By</Text>
                  <Text style={styles.detailValue}>{selectedPayment.collectedBy}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date & Time</Text>
                  <Text style={styles.detailValue}>{selectedPayment.date} at {selectedPayment.time}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <View style={[styles.detailStatus, { backgroundColor: getStatusColor(selectedPayment.status) + '20' }]}>
                    <Icon name={getStatusIcon(selectedPayment.status)} size={16} color={getStatusColor(selectedPayment.status)} />
                    <Text style={[styles.detailStatusText, { color: getStatusColor(selectedPayment.status) }]}>
                      {selectedPayment.status.toUpperCase()}
                    </Text>
                  </View>
                </View>
              </View>

              {selectedPayment.status === 'pending' && (
                <TouchableOpacity
                  style={[styles.submitButton, { backgroundColor: '#4caf50' }]}
                  onPress={() => {
                    setSelectedPayment(null);
                    handleVerifyPayment(selectedPayment.id);
                  }}
                >
                  <Icon name="verified" size={20} color="#ffffff" />
                  <Text style={styles.submitButtonText}>Verify Payment</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </Modal>
      )}
    </View>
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
  paymentCard: {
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
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  paymentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  paymentModeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  paymentMode: {
    fontSize: 12,
    color: '#666',
  },
  paymentStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  paymentStatusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  paymentDetails: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 10,
    gap: 6,
  },
  paymentDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentDetailText: {
    fontSize: 13,
    color: '#666',
  },
  verifyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4caf50',
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 12,
    gap: 8,
  },
  verifyButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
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
  modeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modeButton: {
    flex: 1,
    minWidth: '30%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    gap: 6,
  },
  modeButtonActive: {
    backgroundColor: '#1a237e',
  },
  modeText: {
    fontSize: 12,
    color: '#666',
  },
  modeTextActive: {
    color: '#ffffff',
  },
  submitButton: {
    backgroundColor: '#1a237e',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 20,
    gap: 8,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  detailContainer: {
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
  detailStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  detailStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
});

export default PaymentCollectionScreen;