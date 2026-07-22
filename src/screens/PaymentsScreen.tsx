// src/screens/PaymentsScreen.tsx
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
import { RootStackParamList } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { firestore } from '../services/firebase';

type PaymentsScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MainTabs'>;
};

const PaymentsScreen: React.FC<PaymentsScreenProps> = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState('collection');
  const [totals, setTotals] = useState({
    collection: 0,
    expenses: 0,
  });

  useEffect(() => {
    // Listen to payment collections to sum them up
    const unsubPayments = firestore()
      .collection('paymentCollections')
      .onSnapshot((snapshot) => {
        if (!snapshot) return;
        let sum = 0;
        snapshot.forEach((doc) => {
          const data = doc.data();
          if (data.status === 'collected') {
            sum += Number(data.amount || 0);
          }
        });
        setTotals((prev) => ({ ...prev, collection: sum }));
      });

    // Listen to expenses to sum them up
    const unsubExpenses = firestore()
      .collection('expenses')
      .onSnapshot((snapshot) => {
        if (!snapshot) return;
        let sum = 0;
        snapshot.forEach((doc) => {
          const data = doc.data();
          sum += Number(data.amount || 0);
        });
        setTotals((prev) => ({ ...prev, expenses: sum }));
      });

    return () => {
      unsubPayments();
      unsubExpenses();
    };
  }, []);

  const tabs = [
    { id: 'collection', label: 'Collection', icon: 'payment' },
    { id: 'expenses', label: 'Expenses', icon: 'money-off' },
    { id: 'adjustments', label: 'Adjustments', icon: 'swap-horiz' },
    { id: 'credit', label: 'Credit Parties', icon: 'people' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Payments</Text>
        <TouchableOpacity style={styles.headerButton}>
          <Icon name="print" size={24} color="#1a237e" />
        </TouchableOpacity>
      </View>

      <View style={styles.tabContainer}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[
              styles.tabButton,
              activeTab === tab.id && styles.tabButtonActive,
            ]}
            onPress={() => setActiveTab(tab.id)}
          >
            <Icon
              name={tab.icon}
              size={20}
              color={activeTab === tab.id ? '#1a237e' : '#666'}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === tab.id && styles.tabTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Total Collection</Text>
          <Text style={styles.summaryValue}>₹{totals.collection.toLocaleString()}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Total Expenses</Text>
          <Text style={[styles.summaryValue, styles.expenseValue]}>₹{totals.expenses.toLocaleString()}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Net Balance</Text>
          <Text style={[styles.summaryValue, styles.netValue]}>
            ₹{(totals.collection - totals.expenses).toLocaleString()}
          </Text>
        </View>
      </View>

      {activeTab === 'collection' && (
        <PaymentCollectionTab navigation={navigation} />
      )}
      {activeTab === 'expenses' && (
        <ExpensesTab navigation={navigation} />
      )}
      {activeTab === 'adjustments' && (
        <AdjustmentsTab navigation={navigation} />
      )}
      {activeTab === 'credit' && (
        <CreditPartiesTab navigation={navigation} />
      )}
    </SafeAreaView>
  );
};

// Payment Collection Tab
const PaymentCollectionTab: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [paymentData, setPaymentData] = useState({
    amount: '',
    mode: 'Cash',
    reference: '',
  });

  const paymentModes = ['Cash', 'UPI', 'Card', 'HP Pay', 'DT Plus'];

  useEffect(() => {
    const unsubscribe = firestore()
      .collection('paymentCollections')
      .orderBy('date', 'desc')
      .onSnapshot((snapshot) => {
        if (!snapshot) {
          setLoading(false);
          return;
        }
        const list: any[] = [];
        snapshot.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() });
        });
        setPayments(list);
        setLoading(false);
      }, (err) => {
        console.error(err);
        setLoading(false);
      });

    return () => unsubscribe();
  }, []);

  const handleAddPayment = async () => {
    if (!paymentData.amount) {
      Alert.alert('Error', 'Please enter an amount');
      return;
    }

    try {
      await firestore().collection('paymentCollections').add({
        amount: parseFloat(paymentData.amount) || 0,
        mode: paymentData.mode,
        reference: paymentData.reference,
        status: 'collected',
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        collectedBy: 'Manager',
      });

      Alert.alert('Success', 'Payment collected successfully');
      setModalVisible(false);
      setPaymentData({ amount: '', mode: 'Cash', reference: '' });
    } catch (err) {
      Alert.alert('Error', 'Failed to save payment collection');
    }
  };

  if (loading) {
    return <ActivityIndicator size="small" color="#1a237e" style={{ margin: 20 }} />;
  }

  return (
    <View style={styles.tabContent}>
      <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
        <Icon name="add" size={24} color="#ffffff" />
        <Text style={styles.addButtonText}>Collect Payment</Text>
      </TouchableOpacity>

      <FlatList
        data={payments}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.paymentItem}>
            <View style={styles.paymentLeft}>
              <Text style={styles.paymentAmount}>₹{item.amount.toLocaleString()}</Text>
              <Text style={styles.paymentDetails}>{item.mode} • {item.date} {item.time}</Text>
            </View>
            <View style={[styles.paymentStatus,
            item.status === 'collected' ? styles.statusCollected : styles.statusPending
            ]}>
              <Text style={styles.paymentStatusText}>
                {item.status.toUpperCase()}
              </Text>
            </View>
          </View>
        )}
        showsVerticalScrollIndicator={false}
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
              <Text style={styles.modalTitle}>Collect Payment</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Amount (₹)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter amount"
              keyboardType="numeric"
              value={paymentData.amount}
              onChangeText={(text) => setPaymentData({ ...paymentData, amount: text })}
            />

            <Text style={styles.modalLabel}>Payment Mode</Text>
            <View style={styles.modeGrid}>
              {paymentModes.map((mode) => (
                <TouchableOpacity
                  key={mode}
                  style={[
                    styles.modeButton,
                    paymentData.mode === mode && styles.modeButtonActive,
                  ]}
                  onPress={() => setPaymentData({ ...paymentData, mode })}
                >
                  <Text style={[
                    styles.modeText,
                    paymentData.mode === mode && styles.modeTextActive,
                  ]}>
                    {mode}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalLabel}>Reference (Optional)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Transaction ID / Reference"
              value={paymentData.reference}
              onChangeText={(text) => setPaymentData({ ...paymentData, reference: text })}
            />

            <TouchableOpacity style={styles.submitButton} onPress={handleAddPayment}>
              <Text style={styles.submitButtonText}>Collect Payment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// Expenses Tab
const ExpensesTab: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [expenseData, setExpenseData] = useState({
    category: 'Electricity',
    description: '',
    amount: '',
    paymentMode: 'Cash',
    billNumber: '',
  });

  const categories = ['Salary', 'Electricity', 'Water', 'Maintenance', 'Rent', 'Other'];
  const paymentModes = ['Cash', 'UPI', 'Card'];

  useEffect(() => {
    const unsubscribe = firestore()
      .collection('expenses')
      .orderBy('date', 'desc')
      .onSnapshot((snapshot) => {
        if (!snapshot) {
          setLoading(false);
          return;
        }
        const list: any[] = [];
        snapshot.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() });
        });
        setExpenses(list);
        setLoading(false);
      }, (err) => {
        console.error(err);
        setLoading(false);
      });

    return () => unsubscribe();
  }, []);

  const handleAddExpense = async () => {
    if (!expenseData.amount || !expenseData.category) {
      Alert.alert('Error', 'Please fill in category and amount');
      return;
    }

    try {
      await firestore().collection('expenses').add({
        category: expenseData.category,
        description: expenseData.description,
        amount: parseFloat(expenseData.amount) || 0,
        paymentMode: expenseData.paymentMode,
        billNumber: expenseData.billNumber,
        date: new Date().toISOString().split('T')[0],
      });

      Alert.alert('Success', 'Expense added successfully');
      setModalVisible(false);
      setExpenseData({ category: 'Electricity', description: '', amount: '', paymentMode: 'Cash', billNumber: '' });
    } catch (err) {
      Alert.alert('Error', 'Failed to save expense');
    }
  };

  if (loading) {
    return <ActivityIndicator size="small" color="#1a237e" style={{ margin: 20 }} />;
  }

  return (
    <View style={styles.tabContent}>
      <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
        <Icon name="add" size={24} color="#ffffff" />
        <Text style={styles.addButtonText}>Add Expense</Text>
      </TouchableOpacity>

      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.expenseItem}>
            <View style={styles.expenseLeft}>
              <Text style={styles.expenseCategory}>{item.category}</Text>
              <Text style={styles.expenseDescription}>{item.description}</Text>
              <Text style={styles.expenseDate}>{item.date}</Text>
            </View>
            <Text style={styles.expenseAmount}>-₹{item.amount.toLocaleString()}</Text>
          </View>
        )}
        showsVerticalScrollIndicator={false}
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
              <Text style={styles.modalTitle}>Add Expense</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Category</Text>
            <View style={styles.categoryGrid}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.categoryButton,
                    expenseData.category === cat && styles.categoryButtonActive,
                  ]}
                  onPress={() => setExpenseData({ ...expenseData, category: cat })}
                >
                  <Text style={[
                    styles.categoryText,
                    expenseData.category === cat && styles.categoryTextActive,
                  ]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalLabel}>Description</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter description"
              value={expenseData.description}
              onChangeText={(text) => setExpenseData({ ...expenseData, description: text })}
            />

            <Text style={styles.modalLabel}>Amount (₹)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter amount"
              keyboardType="numeric"
              value={expenseData.amount}
              onChangeText={(text) => setExpenseData({ ...expenseData, amount: text })}
            />

            <Text style={styles.modalLabel}>Payment Mode</Text>
            <View style={styles.modeGrid}>
              {paymentModes.map((mode) => (
                <TouchableOpacity
                  key={mode}
                  style={[
                    styles.modeButton,
                    expenseData.paymentMode === mode && styles.modeButtonActive,
                  ]}
                  onPress={() => setExpenseData({ ...expenseData, paymentMode: mode })}
                >
                  <Text style={[
                    styles.modeText,
                    expenseData.paymentMode === mode && styles.modeTextActive,
                  ]}>
                    {mode}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalLabel}>Bill Number (Optional)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter bill number"
              value={expenseData.billNumber}
              onChangeText={(text) => setExpenseData({ ...expenseData, billNumber: text })}
            />

            <TouchableOpacity style={styles.submitButton} onPress={handleAddExpense}>
              <Text style={styles.submitButtonText}>Add Expense</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// Adjustments Tab
const AdjustmentsTab: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [adjustments, setAdjustments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [adjustmentData, setAdjustmentData] = useState({
    type: 'addition',
    reason: '',
    amount: '',
  });

  useEffect(() => {
    const unsubscribe = firestore()
      .collection('adjustments')
      .orderBy('date', 'desc')
      .onSnapshot((snapshot) => {
        if (!snapshot) {
          setLoading(false);
          return;
        }
        const list: any[] = [];
        snapshot.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() });
        });
        setAdjustments(list);
        setLoading(false);
      }, (err) => {
        console.error(err);
        setLoading(false);
      });

    return () => unsubscribe();
  }, []);

  const handleAddAdjustment = async () => {
    if (!adjustmentData.amount || !adjustmentData.reason) {
      Alert.alert('Error', 'Please fill in reason and amount');
      return;
    }

    try {
      await firestore().collection('adjustments').add({
        type: adjustmentData.type,
        reason: adjustmentData.reason,
        amount: parseFloat(adjustmentData.amount) || 0,
        status: 'approved',
        approvedBy: 'Manager',
        date: new Date().toISOString().split('T')[0],
      });

      Alert.alert('Success', 'Adjustment added successfully');
      setModalVisible(false);
      setAdjustmentData({ type: 'addition', reason: '', amount: '' });
    } catch (err) {
      Alert.alert('Error', 'Failed to save adjustment');
    }
  };

  if (loading) {
    return <ActivityIndicator size="small" color="#1a237e" style={{ margin: 20 }} />;
  }

  return (
    <View style={styles.tabContent}>
      <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
        <Icon name="add" size={24} color="#ffffff" />
        <Text style={styles.addButtonText}>Add Adjustment</Text>
      </TouchableOpacity>

      <FlatList
        data={adjustments}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.adjustmentItem,
          item.type === 'addition' ? styles.additionItem : styles.deductionItem
          ]}>
            <View style={styles.adjustmentLeft}>
              <View style={styles.adjustmentType}>
                <Icon
                  name={item.type === 'addition' ? 'add-circle' : 'remove-circle'}
                  size={20}
                  color={item.type === 'addition' ? '#4caf50' : '#f44336'}
                />
                <Text style={styles.adjustmentReason}>{item.reason}</Text>
              </View>
              <Text style={styles.adjustmentDate}>{item.date}</Text>
            </View>
            <View style={styles.adjustmentRight}>
              <Text style={[
                styles.adjustmentAmount,
                item.type === 'addition' ? styles.additionAmount : styles.deductionAmount
              ]}>
                {item.type === 'addition' ? '+' : '-'}₹{item.amount.toLocaleString()}
              </Text>
              <View style={[styles.adjustmentStatus,
              item.status === 'approved' ? styles.statusApproved : styles.statusPending
              ]}>
                <Text style={styles.adjustmentStatusText}>
                  {item.status.toUpperCase()}
                </Text>
              </View>
            </View>
          </View>
        )}
        showsVerticalScrollIndicator={false}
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
              <Text style={styles.modalTitle}>Add Adjustment</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Adjustment Type</Text>
            <View style={styles.typeContainer}>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  adjustmentData.type === 'addition' && styles.typeButtonActive,
                  styles.additionType,
                ]}
                onPress={() => setAdjustmentData({ ...adjustmentData, type: 'addition' })}
              >
                <Icon name="add" size={20} color={adjustmentData.type === 'addition' ? '#ffffff' : '#4caf50'} />
                <Text style={[
                  styles.typeText,
                  adjustmentData.type === 'addition' && styles.typeTextActive,
                ]}>
                  Addition
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  adjustmentData.type === 'deduction' && styles.typeButtonActive,
                  styles.deductionType,
                ]}
                onPress={() => setAdjustmentData({ ...adjustmentData, type: 'deduction' })}
              >
                <Icon name="remove" size={20} color={adjustmentData.type === 'deduction' ? '#ffffff' : '#f44336'} />
                <Text style={[
                  styles.typeText,
                  adjustmentData.type === 'deduction' && styles.typeTextActive,
                ]}>
                  Deduction
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Reason</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter reason for adjustment"
              value={adjustmentData.reason}
              onChangeText={(text) => setAdjustmentData({ ...adjustmentData, reason: text })}
            />

            <Text style={styles.modalLabel}>Amount (₹)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter amount"
              keyboardType="numeric"
              value={adjustmentData.amount}
              onChangeText={(text) => setAdjustmentData({ ...adjustmentData, amount: text })}
            />

            <TouchableOpacity style={styles.submitButton} onPress={handleAddAdjustment}>
              <Text style={styles.submitButtonText}>Add Adjustment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// Credit Parties Tab
const CreditPartiesTab: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [parties, setParties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'debtor' | 'creditor'>('debtor');
  const [partyData, setPartyData] = useState({
    name: '',
    phone: '',
    address: '',
    creditLimit: '',
    type: 'debtor' as 'debtor' | 'creditor',
  });

  useEffect(() => {
    const unsubscribe = firestore()
      .collection('creditParties')
      .orderBy('name', 'asc')
      .onSnapshot((snapshot) => {
        if (!snapshot) {
          setLoading(false);
          return;
        }
        const list: any[] = [];
        snapshot.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() });
        });
        setParties(list);
        setLoading(false);
      }, (err) => {
        console.error(err);
        setLoading(false);
      });

    return () => unsubscribe();
  }, []);

  const handleAddParty = async () => {
    if (!partyData.name || !partyData.phone) {
      Alert.alert('Error', 'Please fill name and phone number');
      return;
    }

    try {
      await firestore().collection('creditParties').add({
        name: partyData.name,
        phone: partyData.phone,
        address: partyData.address,
        creditLimit: parseFloat(partyData.creditLimit) || 0,
        type: partyData.type,
        balance: 0,
        totalCredit: 0,
        totalPaid: 0,
        status: 'active',
      });

      Alert.alert('Success', `${partyData.type === 'debtor' ? 'Debtor' : 'Creditor'} added successfully`);
      setModalVisible(false);
      setPartyData({
        name: '',
        phone: '',
        address: '',
        creditLimit: '',
        type: activeTab,
      });
    } catch (err) {
      Alert.alert('Error', 'Failed to save party');
    }
  };

  const handleOpenAddModal = () => {
    setPartyData({
      name: '',
      phone: '',
      address: '',
      creditLimit: '',
      type: activeTab,
    });
    setModalVisible(true);
  };

  const tabParties = parties.filter(p => (p.type || 'debtor') === activeTab);

  if (loading) {
    return <ActivityIndicator size="small" color="#1a237e" style={{ margin: 20 }} />;
  }

  return (
    <View style={styles.tabContent}>
      {/* Debtors vs Creditors Toggle */}
      <View style={styles.partyTabContainer}>
        <TouchableOpacity
          style={[styles.partyTabButton, activeTab === 'debtor' && styles.partyTabButtonActive]}
          onPress={() => setActiveTab('debtor')}
        >
          <Icon name="people" size={18} color={activeTab === 'debtor' ? '#1a237e' : '#666'} />
          <Text style={[styles.partyTabText, activeTab === 'debtor' && styles.partyTabTextActive]}>
            Debtors (Customers)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.partyTabButton, activeTab === 'creditor' && styles.partyTabButtonActive]}
          onPress={() => setActiveTab('creditor')}
        >
          <Icon name="business" size={18} color={activeTab === 'creditor' ? '#1a237e' : '#666'} />
          <Text style={[styles.partyTabText, activeTab === 'creditor' && styles.partyTabTextActive]}>
            Creditors (Suppliers)
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.addButton} onPress={handleOpenAddModal}>
        <Icon name="add" size={24} color="#ffffff" />
        <Text style={styles.addButtonText}>
          {activeTab === 'debtor' ? 'Add Debtor' : 'Add Creditor'}
        </Text>
      </TouchableOpacity>

      <FlatList
        data={tabParties}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.partyItem}>
            <View style={styles.partyInfo}>
              <Text style={styles.partyName}>{item.name}</Text>
              <Text style={styles.partyPhone}>{item.phone}</Text>
            </View>
            <View style={styles.partyBalance}>
              <Text style={styles.partyBalanceLabel}>
                {activeTab === 'debtor' ? 'Balance Due' : 'Balance Payable'}
              </Text>
              <Text style={[
                styles.partyBalanceValue,
                item.balance > 0 ? styles.balanceDue : styles.balancePaid
              ]}>
                ₹{item.balance.toLocaleString()}
              </Text>
            </View>
          </TouchableOpacity>
        )}
        showsVerticalScrollIndicator={false}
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
              <Text style={styles.modalTitle}>
                {partyData.type === 'debtor' ? 'Add Debtor' : 'Add Creditor'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalLabel}>Party Type</Text>
              <View style={styles.partyTypeSelector}>
                <TouchableOpacity
                  style={[styles.partyTypeButton, partyData.type === 'debtor' && styles.partyTypeButtonActive]}
                  onPress={() => setPartyData({ ...partyData, type: 'debtor' })}
                >
                  <Text style={[styles.partyTypeText, partyData.type === 'debtor' && styles.partyTypeTextActive]}>
                    Debtor (Customer)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.partyTypeButton, partyData.type === 'creditor' && styles.partyTypeButtonActive]}
                  onPress={() => setPartyData({ ...partyData, type: 'creditor' })}
                >
                  <Text style={[styles.partyTypeText, partyData.type === 'creditor' && styles.partyTypeTextActive]}>
                    Creditor (Supplier)
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.modalLabel}>Party Name</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter party name"
                value={partyData.name}
                onChangeText={(text) => setPartyData({ ...partyData, name: text })}
              />

              <Text style={styles.modalLabel}>Phone Number</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter phone number"
                keyboardType="phone-pad"
                value={partyData.phone}
                onChangeText={(text) => setPartyData({ ...partyData, phone: text })}
              />

              <Text style={styles.modalLabel}>Address</Text>
              <TextInput
                style={[styles.modalInput, styles.textArea]}
                placeholder="Enter address"
                multiline
                numberOfLines={3}
                value={partyData.address}
                onChangeText={(text) => setPartyData({ ...partyData, address: text })}
              />

              <Text style={styles.modalLabel}>Credit Limit (₹)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter credit limit"
                keyboardType="numeric"
                value={partyData.creditLimit}
                onChangeText={(text) => setPartyData({ ...partyData, creditLimit: text })}
              />

              <TouchableOpacity style={styles.submitButton} onPress={handleAddParty}>
                <Text style={styles.submitButtonText}>
                  {partyData.type === 'debtor' ? 'Add Debtor' : 'Add Creditor'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// Shared styles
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
  headerButton: {
    padding: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 8,
    paddingVertical: 8,
    marginTop: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  tabButtonActive: {
    backgroundColor: '#e8eaf6',
  },
  tabText: {
    fontSize: 12,
    color: '#666',
  },
  tabTextActive: {
    color: '#1a237e',
    fontWeight: '600',
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: 12,
    paddingVertical: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryItem: {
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
    color: '#1a237e',
    marginTop: 4,
  },
  expenseValue: {
    color: '#f44336',
  },
  netValue: {
    color: '#4caf50',
  },
  summaryDivider: {
    width: 1,
    backgroundColor: '#e0e0e0',
  },
  tabContent: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  addButton: {
    backgroundColor: '#1a237e',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 12,
    gap: 8,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  paymentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  paymentLeft: {
    flex: 1,
  },
  paymentAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a237e',
  },
  paymentDetails: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  paymentStatus: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusCollected: {
    backgroundColor: '#e8f5e9',
  },
  statusPending: {
    backgroundColor: '#fff3e0',
  },
  paymentStatusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  expenseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  expenseLeft: {
    flex: 1,
  },
  expenseCategory: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  expenseDescription: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  expenseDate: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  expenseAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f44336',
  },
  adjustmentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  additionItem: {
    borderLeftColor: '#4caf50',
  },
  deductionItem: {
    borderLeftColor: '#f44336',
  },
  adjustmentLeft: {
    flex: 1,
  },
  adjustmentType: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  adjustmentRight: {
    alignItems: 'flex-end',
  },
  adjustmentAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  additionAmount: {
    color: '#4caf50',
  },
  deductionAmount: {
    color: '#f44336',
  },
  adjustmentStatus: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 4,
  },
  statusApproved: {
    backgroundColor: '#e8f5e9',
  },
  adjustmentStatusText: {
    fontSize: 9,
    fontWeight: '600',
  },
  partyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  partyInfo: {
    flex: 1,
  },
  partyName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  partyPhone: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  partyBalance: {
    alignItems: 'flex-end',
  },
  partyBalanceLabel: {
    fontSize: 10,
    color: '#999',
  },
  partyBalanceValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  balanceDue: {
    color: '#f44336',
  },
  balancePaid: {
    color: '#4caf50',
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
  modeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  modeButtonActive: {
    backgroundColor: '#1a237e',
  },
  modeText: {
    fontSize: 14,
    color: '#666',
  },
  modeTextActive: {
    color: '#ffffff',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  categoryButtonActive: {
    backgroundColor: '#1a237e',
  },
  categoryText: {
    fontSize: 14,
    color: '#666',
  },
  categoryTextActive: {
    color: '#ffffff',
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
  partyTabContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 8,
    paddingVertical: 8,
    marginTop: 4,
    marginBottom: 8,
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

export default PaymentsScreen;