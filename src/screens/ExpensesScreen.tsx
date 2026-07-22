// src/screens/ExpensesScreen.tsx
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
import { RootStackParamList, Expense } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { firestore } from '../services/firebase';
import { useIsFocused } from '@react-navigation/native';

type ExpensesScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Expenses'>;
};

const ExpensesScreen: React.FC<ExpensesScreenProps> = ({ navigation }) => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [dateFilter, setDateFilter] = useState('This Month');

  const [newExpense, setNewExpense] = useState({
    category: 'Electricity',
    description: '',
    amount: '',
    paymentMode: 'Cash',
    billNumber: '',
    approvedBy: 'Manager',
  });

  const categories = ['All', 'Salary', 'Electricity', 'Water', 'Maintenance', 'Rent', 'Supplies', 'Other'];
  const paymentModes = ['Cash', 'UPI', 'Card'];
  const dateFilters = ['Today', 'This Week', 'This Month', 'This Year'];

  const isFocused = useIsFocused();

  useEffect(() => {
    if (!isFocused) return;

    const unsubscribe = firestore()
      .collection('expenses')
      .orderBy('date', 'desc')
      .onSnapshot((snapshot) => {
        if (!snapshot) {
          setLoading(false);
          return;
        }
        const list: Expense[] = [];
        snapshot.forEach((doc: any) => {
          const data = doc.data();
          list.push({
            id: doc.id,
            date: data.date || '',
            category: data.category || 'Other',
            description: data.description || '',
            amount: Number(data.amount || 0),
            paymentMode: data.paymentMode || 'Cash',
            billNumber: data.billNumber || '',
            approvedBy: data.approvedBy || 'Manager',
          });
        });
        setExpenses(list);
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
      const snap = await firestore().collection('expenses').orderBy('date', 'desc').get();
      const list: Expense[] = [];
      snap.forEach((doc: any) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          date: data.date || '',
          category: data.category || 'Other',
          description: data.description || '',
          amount: Number(data.amount || 0),
          paymentMode: data.paymentMode || 'Cash',
          billNumber: data.billNumber || '',
          approvedBy: data.approvedBy || 'Manager',
        });
      });
      setExpenses(list);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddExpense = async () => {
    if (!newExpense.category || !newExpense.description || !newExpense.amount || !newExpense.approvedBy) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }

    try {
      await firestore().collection('expenses').add({
        date: new Date().toISOString().split('T')[0],
        category: newExpense.category,
        description: newExpense.description,
        amount: parseFloat(newExpense.amount) || 0,
        paymentMode: newExpense.paymentMode,
        billNumber: newExpense.billNumber || `EXP-${Date.now()}`,
        approvedBy: newExpense.approvedBy,
      });

      setModalVisible(false);
      setNewExpense({
        category: 'Electricity',
        description: '',
        amount: '',
        paymentMode: 'Cash',
        billNumber: '',
        approvedBy: 'Manager',
      });
      Alert.alert('Success', 'Expense added successfully');
    } catch (err) {
      Alert.alert('Error', 'Failed to add expense');
    }
  };

  const handleDeleteExpense = (id: string) => {
    Alert.alert(
      'Delete Expense',
      'Are you sure you want to delete this expense?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await firestore().collection('expenses').doc(id).delete();
              Alert.alert('Success', 'Expense deleted successfully');
            } catch (err) {
              Alert.alert('Error', 'Failed to delete expense');
            }
          },
        },
      ]
    );
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Salary': return 'attach-money';
      case 'Electricity': return 'flash-on';
      case 'Water': return 'water-drop';
      case 'Maintenance': return 'build';
      case 'Rent': return 'home';
      case 'Supplies': return 'shopping-cart';
      default: return 'receipt';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Salary': return '#4caf50';
      case 'Electricity': return '#ff9800';
      case 'Water': return '#2196f3';
      case 'Maintenance': return '#9c27b0';
      case 'Rent': return '#f44336';
      case 'Supplies': return '#795548';
      default: return '#607d8b';
    }
  };

  const filteredExpenses = expenses.filter(e => {
    if (selectedCategory !== 'All' && e.category !== selectedCategory) return false;
    return true;
  });

  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  const categoryTotals = categories.filter(c => c !== 'All').map(cat => ({
    category: cat,
    total: expenses.filter(e => e.category === cat).reduce((sum, e) => sum + e.amount, 0),
  })).filter(item => item.total > 0);

  const renderExpenseItem = ({ item }: { item: Expense }) => (
    <TouchableOpacity
      style={styles.expenseCard}
      onLongPress={() => handleDeleteExpense(item.id)}
    >
      <View style={styles.expenseHeader}>
        <View style={[styles.expenseIcon, { backgroundColor: getCategoryColor(item.category) + '20' }]}>
          <Icon name={getCategoryIcon(item.category)} size={24} color={getCategoryColor(item.category)} />
        </View>
        <View style={styles.expenseInfo}>
          <Text style={styles.expenseCategory}>{item.category}</Text>
          <Text style={styles.expenseDescription}>{item.description}</Text>
          <Text style={styles.expenseDate}>{item.date}</Text>
        </View>
        <Text style={styles.expenseAmount}>-₹{item.amount.toLocaleString()}</Text>
      </View>

      <View style={styles.expenseFooter}>
        <View style={styles.expenseMeta}>
          <Icon name="payment" size={14} color="#666" />
          <Text style={styles.expenseMetaText}>{item.paymentMode}</Text>
        </View>
        {item.billNumber && (
          <View style={styles.expenseMeta}>
            <Icon name="receipt" size={14} color="#666" />
            <Text style={styles.expenseMetaText}>Bill: {item.billNumber}</Text>
          </View>
        )}
        <View style={styles.expenseMeta}>
          <Icon name="person" size={14} color="#666" />
          <Text style={styles.expenseMetaText}>Approved: {item.approvedBy}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1a237e" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading expenses...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#1a237e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Expenses</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
          <Icon name="add" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Expenses</Text>
          <Text style={[styles.summaryValue, { color: '#f44336' }]}>
            ₹{totalExpenses.toLocaleString()}
          </Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>This Month</Text>
          <Text style={styles.summaryValue}>
            ₹{expenses
              .filter(e => {
                const expDate = new Date(e.date);
                const now = new Date();
                return expDate.getMonth() === now.getMonth() &&
                  expDate.getFullYear() === now.getFullYear();
              })
              .reduce((sum, e) => sum + e.amount, 0)
              .toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={styles.categoryScroll}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryContainer}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryButton,
                selectedCategory === cat && styles.categoryButtonActive,
              ]}
              onPress={() => setSelectedCategory(cat)}
            >
              {cat !== 'All' && (
                <Icon
                  name={getCategoryIcon(cat)}
                  size={16}
                  color={selectedCategory === cat ? '#ffffff' : getCategoryColor(cat)}
                />
              )}
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === cat && styles.categoryTextActive,
                ]}
              >
                {cat}
                {cat !== 'All' && (
                  <Text style={styles.categoryCount}>
                    {' '}({expenses.filter(e => e.category === cat).length})
                  </Text>
                )}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {categoryTotals.length > 0 && (
        <View style={styles.categorySummary}>
          <Text style={styles.categorySummaryTitle}>Category Breakdown</Text>
          {categoryTotals.map((item) => (
            <View key={item.category} style={styles.categoryBreakdown}>
              <View style={styles.categoryBreakdownLabel}>
                <View style={[styles.categoryDot, { backgroundColor: getCategoryColor(item.category) }]} />
                <Text style={styles.categoryBreakdownText}>{item.category}</Text>
              </View>
              <View style={styles.categoryBreakdownBar}>
                <View
                  style={[
                    styles.categoryBreakdownFill,
                    {
                      width: `${(item.total / totalExpenses) * 100}%`,
                      backgroundColor: getCategoryColor(item.category)
                    }
                  ]}
                />
              </View>
              <Text style={styles.categoryBreakdownAmount}>
                ₹{item.total.toLocaleString()}
              </Text>
            </View>
          ))}
        </View>
      )}

      <FlatList
        data={filteredExpenses}
        renderItem={renderExpenseItem}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="money-off" size={64} color="#ddd" />
            <Text style={styles.emptyStateTitle}>No Expenses Found</Text>
            <Text style={styles.emptyStateText}>
              Add your first expense by tapping the + button
            </Text>
          </View>
        }
      />

      {/* Add Expense Modal */}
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

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalLabel}>Category</Text>
              <View style={styles.categoryGrid}>
                {categories.filter(c => c !== 'All').map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryGridButton,
                      newExpense.category === cat && styles.categoryGridButtonActive,
                    ]}
                    onPress={() => setNewExpense({ ...newExpense, category: cat })}
                  >
                    <Icon
                      name={getCategoryIcon(cat)}
                      size={20}
                      color={newExpense.category === cat ? '#ffffff' : getCategoryColor(cat)}
                    />
                    <Text
                      style={[
                        styles.categoryGridText,
                        newExpense.category === cat && styles.categoryGridTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.modalLabel}>Description</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter description"
                value={newExpense.description}
                onChangeText={(text) => setNewExpense({ ...newExpense, description: text })}
              />

              <Text style={styles.modalLabel}>Amount (₹)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter amount"
                keyboardType="numeric"
                value={newExpense.amount}
                onChangeText={(text) => setNewExpense({ ...newExpense, amount: text })}
              />

              <Text style={styles.modalLabel}>Payment Mode</Text>
              <View style={styles.modeGrid}>
                {paymentModes.map((mode) => (
                  <TouchableOpacity
                    key={mode}
                    style={[
                      styles.modeButton,
                      newExpense.paymentMode === mode && styles.modeButtonActive,
                    ]}
                    onPress={() => setNewExpense({ ...newExpense, paymentMode: mode })}
                  >
                    <Icon
                      name={mode === 'Cash' ? 'attach-money' : mode === 'UPI' ? 'payment' : 'credit-card'}
                      size={20}
                      color={newExpense.paymentMode === mode ? '#ffffff' : '#666'}
                    />
                    <Text
                      style={[
                        styles.modeText,
                        newExpense.paymentMode === mode && styles.modeTextActive,
                      ]}
                    >
                      {mode}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.modalLabel}>Bill Number (Optional)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter bill number"
                value={newExpense.billNumber}
                onChangeText={(text) => setNewExpense({ ...newExpense, billNumber: text })}
              />

              <Text style={styles.modalLabel}>Approved By</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Enter approver name"
                value={newExpense.approvedBy}
                onChangeText={(text) => setNewExpense({ ...newExpense, approvedBy: text })}
              />

              <TouchableOpacity style={styles.submitButton} onPress={handleAddExpense}>
                <Text style={styles.submitButtonText}>Add Expense</Text>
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
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 4,
    color: '#1a237e',
  },
  summaryDivider: {
    width: 1,
    backgroundColor: '#e0e0e0',
  },
  categoryScroll: {
    backgroundColor: '#ffffff',
    marginTop: 4,
    paddingVertical: 8,
  },
  categoryContainer: {
    paddingHorizontal: 16,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#f5f6fa',
    gap: 6,
  },
  categoryButtonActive: {
    backgroundColor: '#1a237e',
  },
  categoryText: {
    fontSize: 13,
    color: '#666',
  },
  categoryTextActive: {
    color: '#ffffff',
  },
  categoryCount: {
    fontSize: 10,
    color: '#999',
  },
  categorySummary: {
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: 12,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  categorySummaryTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  categoryBreakdown: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  categoryBreakdownLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 80,
    gap: 6,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryBreakdownText: {
    fontSize: 12,
    color: '#666',
  },
  categoryBreakdownBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#f0f0f0',
    borderRadius: 3,
  },
  categoryBreakdownFill: {
    height: '100%',
    borderRadius: 3,
  },
  categoryBreakdownAmount: {
    fontSize: 12,
    fontWeight: '500',
    color: '#333',
    minWidth: 70,
    textAlign: 'right',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  expenseCard: {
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
  expenseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  expenseIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  expenseInfo: {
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
    fontWeight: 'bold',
    color: '#f44336',
  },
  expenseFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    gap: 12,
  },
  expenseMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  expenseMetaText: {
    fontSize: 11,
    color: '#666',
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
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryGridButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    gap: 6,
  },
  categoryGridButtonActive: {
    backgroundColor: '#1a237e',
  },
  categoryGridText: {
    fontSize: 13,
    color: '#666',
  },
  categoryGridTextActive: {
    color: '#ffffff',
  },
  modeGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  modeButton: {
    flex: 1,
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

export default ExpensesScreen;