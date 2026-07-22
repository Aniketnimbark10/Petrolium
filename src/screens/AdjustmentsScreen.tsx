// src/screens/AdjustmentsScreen.tsx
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
import { RootStackParamList, Adjustment } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { firestore } from '../services/firebase';
import { useIsFocused } from '@react-navigation/native';

type AdjustmentsScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Adjustments'>;
};

const AdjustmentsScreen: React.FC<AdjustmentsScreenProps> = ({ navigation }) => {
  const [adjustments, setAdjustments] = useState<Adjustment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  const [newAdjustment, setNewAdjustment] = useState({
    type: 'addition',
    reason: '',
    amount: '',
    approvedBy: 'Manager',
  });

  const filterOptions = [
    { id: 'all', label: 'All' },
    { id: 'approved', label: 'Approved' },
    { id: 'pending', label: 'Pending' },
    { id: 'rejected', label: 'Rejected' },
  ];

  const isFocused = useIsFocused();

  useEffect(() => {
    if (!isFocused) return;

    const unsubscribe = firestore()
      .collection('adjustments')
      .orderBy('date', 'desc')
      .onSnapshot((snapshot) => {
        if (!snapshot) {
          setLoading(false);
          return;
        }
        const list: Adjustment[] = [];
        snapshot.forEach((doc: any) => {
          const data = doc.data();
          list.push({
            id: doc.id,
            date: data.date || '',
            type: data.type || 'addition',
            reason: data.reason || '',
            amount: Number(data.amount || 0),
            approvedBy: data.approvedBy || 'Manager',
            status: data.status || 'pending',
          });
        });
        setAdjustments(list);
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
      const snap = await firestore().collection('adjustments').orderBy('date', 'desc').get();
      const list: Adjustment[] = [];
      snap.forEach((doc: any) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          date: data.date || '',
          type: data.type || 'addition',
          reason: data.reason || '',
          amount: Number(data.amount || 0),
          approvedBy: data.approvedBy || 'Manager',
          status: data.status || 'pending',
        });
      });
      setAdjustments(list);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddAdjustment = async () => {
    if (!newAdjustment.reason || !newAdjustment.amount || !newAdjustment.approvedBy) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }

    try {
      await firestore().collection('adjustments').add({
        date: new Date().toISOString().split('T')[0],
        type: newAdjustment.type,
        reason: newAdjustment.reason,
        amount: parseFloat(newAdjustment.amount) || 0,
        approvedBy: newAdjustment.approvedBy,
        status: 'pending',
      });

      setModalVisible(false);
      setNewAdjustment({
        type: 'addition',
        reason: '',
        amount: '',
        approvedBy: 'Manager',
      });
      Alert.alert('Success', 'Adjustment added successfully');
    } catch (err) {
      Alert.alert('Error', 'Failed to add adjustment');
    }
  };

  const handleUpdateStatus = (id: string, status: Adjustment['status']) => {
    Alert.alert(
      'Update Status',
      `Are you sure you want to ${status} this adjustment?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              await firestore().collection('adjustments').doc(id).update({ status });
              Alert.alert('Success', `Adjustment ${status} successfully`);
            } catch (err) {
              Alert.alert('Error', 'Failed to update adjustment status');
            }
          },
        },
      ]
    );
  };

  const handleDeleteAdjustment = (id: string) => {
    Alert.alert(
      'Delete Adjustment',
      'Are you sure you want to delete this adjustment?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await firestore().collection('adjustments').doc(id).delete();
              Alert.alert('Success', 'Adjustment deleted successfully');
            } catch (err) {
              Alert.alert('Error', 'Failed to delete adjustment');
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return '#4caf50';
      case 'pending': return '#ff9800';
      case 'rejected': return '#f44336';
      default: return '#999';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return 'check-circle';
      case 'pending': return 'pending';
      case 'rejected': return 'cancel';
      default: return 'help';
    }
  };

  const filteredAdjustments = adjustments.filter(a => {
    if (activeFilter === 'all') return true;
    return a.status === activeFilter;
  });

  const totalAdditions = adjustments
    .filter(a => a.type === 'addition' && a.status === 'approved')
    .reduce((sum, a) => sum + a.amount, 0);

  const totalDeductions = adjustments
    .filter(a => a.type === 'deduction' && a.status === 'approved')
    .reduce((sum, a) => sum + a.amount, 0);

  const netAdjustment = totalAdditions - totalDeductions;

  const renderAdjustmentItem = ({ item }: { item: Adjustment }) => (
    <TouchableOpacity
      style={[
        styles.adjustmentCard,
        item.type === 'addition' ? styles.additionCard : styles.deductionCard,
      ]}
      onLongPress={() => handleDeleteAdjustment(item.id)}
    >
      <View style={styles.adjustmentHeader}>
        <View style={styles.adjustmentLeft}>
          <View style={[
            styles.adjustmentTypeIcon,
            { backgroundColor: item.type === 'addition' ? '#4caf50' : '#f44336' }
          ]}>
            <Icon
              name={item.type === 'addition' ? 'add' : 'remove'}
              size={20}
              color="#ffffff"
            />
          </View>
          <View>
            <Text style={styles.adjustmentReason}>{item.reason}</Text>
            <Text style={styles.adjustmentDate}>{item.date}</Text>
          </View>
        </View>
        <View style={[styles.adjustmentStatus, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Icon name={getStatusIcon(item.status)} size={14} color={getStatusColor(item.status)} />
          <Text style={[styles.adjustmentStatusText, { color: getStatusColor(item.status) }]}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.adjustmentDetails}>
        <Text style={[
          styles.adjustmentAmount,
          item.type === 'addition' ? styles.additionAmount : styles.deductionAmount
        ]}>
          {item.type === 'addition' ? '+' : '-'}₹{item.amount.toLocaleString()}
        </Text>
        <Text style={styles.adjustmentApprovedBy}>
          Approved by: {item.approvedBy}
        </Text>
      </View>

      {item.status === 'pending' && (
        <View style={styles.adjustmentActions}>
          <TouchableOpacity
            style={[styles.actionButton, styles.approveButton]}
            onPress={() => handleUpdateStatus(item.id, 'approved')}
          >
            <Icon name="check" size={16} color="#ffffff" />
            <Text style={styles.actionButtonText}>Approve</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.rejectButton]}
            onPress={() => handleUpdateStatus(item.id, 'rejected')}
          >
            <Icon name="close" size={16} color="#ffffff" />
            <Text style={styles.actionButtonText}>Reject</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1a237e" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading adjustments...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#1a237e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Adjustments</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
          <Icon name="add" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Additions</Text>
          <Text style={[styles.summaryValue, { color: '#4caf50' }]}>
            +₹{totalAdditions.toLocaleString()}
          </Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Deductions</Text>
          <Text style={[styles.summaryValue, { color: '#f44336' }]}>
            -₹{totalDeductions.toLocaleString()}
          </Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Net Adjustment</Text>
          <Text style={[
            styles.summaryValue,
            netAdjustment >= 0 ? { color: '#4caf50' } : { color: '#f44336' }
          ]}>
            {netAdjustment >= 0 ? '+' : ''}₹{netAdjustment.toLocaleString()}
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
                  {adjustments.filter(a => a.status === filter.id).length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filteredAdjustments}
        renderItem={renderAdjustmentItem}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="swap-horiz" size={64} color="#ddd" />
            <Text style={styles.emptyStateTitle}>No Adjustments</Text>
            <Text style={styles.emptyStateText}>
              Add an adjustment by tapping the + button
            </Text>
          </View>
        }
      />

      {/* Add Adjustment Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Adjustment</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalLabel}>Adjustment Type</Text>
              <View style={styles.typeContainer}>
                <TouchableOpacity
                  style={[
                    styles.typeButton,
                    newAdjustment.type === 'addition' && styles.typeButtonActive,
                    styles.additionType,
                  ]}
                  onPress={() => setNewAdjustment({ ...newAdjustment, type: 'addition' })}
                >
                  <Icon
                    name="add"
                    size={24}
                    color={newAdjustment.type === 'addition' ? '#ffffff' : '#4caf50'}
                  />
                  <Text
                    style={[
                      styles.typeText,
                      newAdjustment.type === 'addition' && styles.typeTextActive,
                    ]}
                  >
                    Addition
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.typeButton,
                    newAdjustment.type === 'deduction' && styles.typeButtonActive,
                    styles.deductionType,
                  ]}
                  onPress={() => setNewAdjustment({ ...newAdjustment, type: 'deduction' })}
                >
                  <Icon
                    name="remove"
                    size={24}
                    color={newAdjustment.type === 'deduction' ? '#ffffff' : '#f44336'}
                  />
                  <Text
                    style={[
                      styles.typeText,
                      newAdjustment.type === 'deduction' && styles.typeTextActive,
                    ]}
                  >
                    Deduction
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.modalLabel}>Reason</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter reason for adjustment"
                value={newAdjustment.reason}
                onChangeText={(text) => setNewAdjustment({ ...newAdjustment, reason: text })}
              />

              <Text style={styles.modalLabel}>Amount (₹)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter amount"
                keyboardType="numeric"
                value={newAdjustment.amount}
                onChangeText={(text) => setNewAdjustment({ ...newAdjustment, amount: text })}
              />

              <Text style={styles.modalLabel}>Approved By</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter approver name"
                value={newAdjustment.approvedBy}
                onChangeText={(text) => setNewAdjustment({ ...newAdjustment, approvedBy: text })}
              />

              <TouchableOpacity style={styles.submitButton} onPress={handleAddAdjustment}>
                <Text style={styles.submitButtonText}>Add Adjustment</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    fontSize: 16,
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
  adjustmentCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderLeftWidth: 4,
  },
  additionCard: {
    borderLeftColor: '#4caf50',
  },
  deductionCard: {
    borderLeftColor: '#f44336',
  },
  adjustmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  adjustmentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  adjustmentTypeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  adjustmentReason: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  adjustmentDate: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  adjustmentStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  adjustmentStatusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  adjustmentDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  adjustmentAmount: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  additionAmount: {
    color: '#4caf50',
  },
  deductionAmount: {
    color: '#f44336',
  },
  adjustmentApprovedBy: {
    fontSize: 12,
    color: '#666',
  },
  adjustmentActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  approveButton: {
    backgroundColor: '#4caf50',
  },
  rejectButton: {
    backgroundColor: '#f44336',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 12,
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
  additionType: {
    borderColor: '#4caf50',
    backgroundColor: '#e8f5e9',
  },
  deductionType: {
    borderColor: '#f44336',
    backgroundColor: '#ffebee',
  },
  typeText: {
    fontSize: 14,
    fontWeight: '500',
  },
  typeTextActive: {
    color: '#1a237e',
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

export default AdjustmentsScreen;