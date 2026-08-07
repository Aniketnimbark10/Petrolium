// src/screens/RegisterDetailScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  RootStackParamList,
  DailyRegister,
  PumpSalesItem,
  CreditDetailEntry,
} from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { firestore } from '../services/firebase';
import { showToast } from '../utils/toast';
import { updateDocument } from '../services/firestoreService';
import {
  computePumpSalesItem,
  computeGrandTotalSales,
  computeTotalCollection,
  computeTotalExpense,
  computeNetCashInHand,
  validateRegisterForm,
} from '../services/registerService';

type RegisterDetailScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'RegisterDetail'>;
  route: any;
};

const RegisterDetailScreen: React.FC<RegisterDetailScreenProps> = ({ navigation, route }) => {
  const { registerId } = route.params;
  const [loading, setLoading] = useState(true);
  const [register, setRegister] = useState<DailyRegister | null>(null);

  // Edit Mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editPumps, setEditPumps] = useState<PumpSalesItem[]>([]);
  const [editPaymentCollection, setEditPaymentCollection] = useState({
    cash: '0',
    upi: '0',
    atmCard: '0',
    hpPay: '0',
    dtPlus: '0',
  });
  const [editExpenses, setEditExpenses] = useState({
    returnAmt: '0',
    staffExpense: '0',
    officeExpense: '0',
    miscExpense: '0',
  });
  const [editAddOilSales, setEditAddOilSales] = useState('0');
  const [editCreditEntries, setEditCreditEntries] = useState<CreditDetailEntry[]>([]);
  const [editRemarks, setEditRemarks] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    const unsubRegister = firestore()
      .collection('registers')
      .doc(registerId)
      .onSnapshot(
        (doc: any) => {
          if (doc && doc.exists) {
            const data = doc.data();
            const regData: DailyRegister = { id: doc.id, ...data };
            setRegister(regData);

            // Populate edit state
            if (regData.pumps) setEditPumps(regData.pumps);
            if (regData.paymentCollection) {
              setEditPaymentCollection({
                cash: String(regData.paymentCollection.cash || 0),
                upi: String(regData.paymentCollection.upi || 0),
                atmCard: String(regData.paymentCollection.atmCard || 0),
                hpPay: String(regData.paymentCollection.hpPay || 0),
                dtPlus: String(regData.paymentCollection.dtPlus || 0),
              });
            }
            if (regData.expensesBreakdown) {
              setEditExpenses({
                returnAmt: String(regData.expensesBreakdown.returnAmt || 0),
                staffExpense: String(regData.expensesBreakdown.staffExpense || 0),
                officeExpense: String(regData.expensesBreakdown.officeExpense || 0),
                miscExpense: String(regData.expensesBreakdown.miscExpense || 0),
              });
            }
            if (regData.cashCalculation) {
              setEditAddOilSales(String(regData.cashCalculation.addOilSales || 0));
            }
            if (regData.creditEntries) setEditCreditEntries(regData.creditEntries);
            if (regData.remarks) setEditRemarks(regData.remarks);
          }
          setLoading(false);
        },
        (err) => {
          console.error('Error fetching register detail:', err);
          setLoading(false);
        }
      );

    return () => unsubRegister();
  }, [registerId]);

  // Reactive Calculations during edit
  const grandTotalSales = computeGrandTotalSales(editPumps);
  const totalCreditAmount = editCreditEntries.reduce((sum, c) => sum + (c.amount || 0), 0);

  const parsedCash = parseFloat(editPaymentCollection.cash) || 0;
  const parsedUpi = parseFloat(editPaymentCollection.upi) || 0;
  const parsedAtm = parseFloat(editPaymentCollection.atmCard) || 0;
  const parsedHpPay = parseFloat(editPaymentCollection.hpPay) || 0;
  const parsedDtPlus = parseFloat(editPaymentCollection.dtPlus) || 0;

  const totalCollection = computeTotalCollection({
    cash: parsedCash,
    upi: parsedUpi,
    atmCard: parsedAtm,
    hpPay: parsedHpPay,
    dtPlus: parsedDtPlus,
    credit: totalCreditAmount,
  });

  const parsedReturn = parseFloat(editExpenses.returnAmt) || 0;
  const parsedStaff = parseFloat(editExpenses.staffExpense) || 0;
  const parsedOffice = parseFloat(editExpenses.officeExpense) || 0;
  const parsedMisc = parseFloat(editExpenses.miscExpense) || 0;

  const totalExpense = computeTotalExpense({
    returnAmt: parsedReturn,
    staffExpense: parsedStaff,
    officeExpense: parsedOffice,
    miscExpense: parsedMisc,
  });

  const parsedOilSales = parseFloat(editAddOilSales) || 0;

  const netCashInHand = computeNetCashInHand(
    grandTotalSales,
    parsedUpi,
    parsedAtm,
    totalCreditAmount,
    totalExpense,
    parsedOilSales
  );

  const updatePumpField = (
    index: number,
    field: 'openingReading' | 'closingReading' | 'testing' | 'rate',
    valueStr: string
  ) => {
    const val = parseFloat(valueStr) || 0;
    const newPumps = [...editPumps];
    const current = newPumps[index];

    let opening = field === 'openingReading' ? val : current.openingReading;
    let closing = field === 'closingReading' ? val : current.closingReading;
    let testing = field === 'testing' ? val : current.testing;
    let rate = field === 'rate' ? val : current.rate;

    newPumps[index] = computePumpSalesItem(opening, closing, testing, rate, current.pumpNumber);
    setEditPumps(newPumps);
  };

  const handleSaveEdit = async () => {
    const valResult = validateRegisterForm({ pumps: editPumps, creditEntries: editCreditEntries });
    if (!valResult.valid) {
      showToast.error('Validation Error', valResult.error || 'Please fix errors');
      return;
    }

    setSavingEdit(true);
    try {
      const updatedFields = {
        pumps: editPumps,
        grandTotalSales,
        paymentCollection: {
          cash: parsedCash,
          upi: parsedUpi,
          atmCard: parsedAtm,
          hpPay: parsedHpPay,
          dtPlus: parsedDtPlus,
          credit: totalCreditAmount,
          totalCollection,
        },
        expensesBreakdown: {
          returnAmt: parsedReturn,
          staffExpense: parsedStaff,
          officeExpense: parsedOffice,
          miscExpense: parsedMisc,
          totalExpense,
        },
        cashCalculation: {
          totalSales: grandTotalSales,
          lessUpi: parsedUpi,
          lessAtmCard: parsedAtm,
          lessCredit: totalCreditAmount,
          lessExpenses: totalExpense,
          addOilSales: parsedOilSales,
          netCashInHand,
        },
        creditEntries: editCreditEntries,
        remarks: editRemarks,
        openingCash: parsedCash,
        closingCash: netCashInHand,
        totalSales: grandTotalSales,
        totalExpenses: totalExpense,
        netCollection: netCashInHand,
      };

      await updateDocument('registers', registerId, updatedFields);
      setIsEditing(false);
      showToast.success('Success', 'Register updated successfully');
    } catch (err) {
      console.error('Error updating register:', err);
      showToast.error('Error', 'Failed to update register');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCloseRegister = async () => {
    try {
      await updateDocument('registers', registerId, { status: 'closed' });
      showToast.success('Success', 'Register closed successfully');
    } catch (err) {
      showToast.error('Error', 'Failed to close register');
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1a237e" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading register details...</Text>
      </View>
    );
  }

  if (!register) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="arrow-back" size={24} color="#1a237e" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Register Not Found</Text>
          <View style={{ width: 24 }} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Screen Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#1a237e" />
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.headerTitle}>Daily Sales Register</Text>
          <Text style={styles.headerSubtitle}>
            {register.date} • {register.shift} Shift
          </Text>
        </View>
        <TouchableOpacity onPress={() => setIsEditing(!isEditing)}>
          <Icon name={isEditing ? 'close' : 'edit'} size={24} color="#1a237e" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Register Top Banner */}
        <View style={styles.statusCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.registerDateText}>{register.date} ({register.day || 'Daily Register'})</Text>
            <Text style={styles.registerMetaText}>
              Reg No: {register.registerNo || register.id.slice(0, 8)} • Prepared By: {register.preparedBy || 'Manager'}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: register.status === 'closed' ? '#4caf50' : '#ff9800' }]}>
            <Text style={styles.statusText}>{(register.status || 'open').toUpperCase()}</Text>
          </View>
        </View>

        {/* 1. Pump Sales Summary */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>PUMP SALES SUMMARY</Text>
          {register.pumps && register.pumps.length > 0 ? (
            register.pumps.map((pump, idx) => (
              <View key={pump.pumpNumber || idx} style={styles.pumpRow}>
                <View style={styles.pumpRowHeader}>
                  <Text style={styles.pumpName}>{pump.pumpNumber}</Text>
                  <Text style={styles.pumpAmount}>₹{(pump.amount || 0).toLocaleString()}</Text>
                </View>
                <View style={styles.pumpMetrics}>
                  <Text style={styles.metricText}>
                    Readings: {pump.openingReading} ➔ {pump.closingReading}
                  </Text>
                  <Text style={styles.metricText}>
                    Net Sales: {pump.netSales}L @ ₹{pump.rate}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No pump readings stored in this register</Text>
          )}

          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>GRAND TOTAL SALES (₹)</Text>
            <Text style={styles.summaryVal}>
              ₹{(register.grandTotalSales || register.totalSales || 0).toLocaleString()}
            </Text>
          </View>
        </View>

        {/* 2. Payment Collection Breakdown */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>PAYMENT COLLECTION</Text>
          {register.paymentCollection ? (
            <>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Cash</Text>
                <Text style={styles.detailValue}>₹{(register.paymentCollection.cash || 0).toLocaleString()}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>UPI</Text>
                <Text style={styles.detailValue}>₹{(register.paymentCollection.upi || 0).toLocaleString()}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>ATM / Card</Text>
                <Text style={styles.detailValue}>₹{(register.paymentCollection.atmCard || 0).toLocaleString()}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>HP Pay</Text>
                <Text style={styles.detailValue}>₹{(register.paymentCollection.hpPay || 0).toLocaleString()}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>DT Plus</Text>
                <Text style={styles.detailValue}>₹{(register.paymentCollection.dtPlus || 0).toLocaleString()}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Credit</Text>
                <Text style={styles.detailValue}>₹{(register.paymentCollection.credit || 0).toLocaleString()}</Text>
              </View>
              <View style={[styles.summaryBox, { marginTop: 10 }]}>
                <Text style={styles.summaryLabel}>TOTAL COLLECTION</Text>
                <Text style={styles.summaryVal}>
                  ₹{(register.paymentCollection.totalCollection || 0).toLocaleString()}
                </Text>
              </View>
            </>
          ) : (
            <Text style={styles.emptyText}>Payment collection breakdown unavailable</Text>
          )}
        </View>

        {/* 3. Expenses & Cash Calculation */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>CASH CALCULATION</Text>
          {register.cashCalculation ? (
            <>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Total Sales</Text>
                <Text style={styles.detailValue}>₹{(register.cashCalculation.totalSales || 0).toLocaleString()}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Less : UPI</Text>
                <Text style={[styles.detailValue, { color: '#c62828' }]}>
                  - ₹{(register.cashCalculation.lessUpi || 0).toLocaleString()}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Less : ATM / Card</Text>
                <Text style={[styles.detailValue, { color: '#c62828' }]}>
                  - ₹{(register.cashCalculation.lessAtmCard || 0).toLocaleString()}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Less : Credit</Text>
                <Text style={[styles.detailValue, { color: '#c62828' }]}>
                  - ₹{(register.cashCalculation.lessCredit || 0).toLocaleString()}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Less : Expenses</Text>
                <Text style={[styles.detailValue, { color: '#c62828' }]}>
                  - ₹{(register.cashCalculation.lessExpenses || 0).toLocaleString()}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Add : Oil Sales</Text>
                <Text style={[styles.detailValue, { color: '#2e7d32' }]}>
                  + ₹{(register.cashCalculation.addOilSales || 0).toLocaleString()}
                </Text>
              </View>
              <View style={[styles.summaryBox, { backgroundColor: '#e8f5e9', borderLeftColor: '#2e7d32' }]}>
                <Text style={[styles.summaryLabel, { color: '#1b5e20' }]}>NET CASH IN HAND</Text>
                <Text style={[styles.summaryVal, { color: '#2e7d32' }]}>
                  ₹{(register.cashCalculation.netCashInHand || register.netCollection || 0).toLocaleString()}
                </Text>
              </View>
            </>
          ) : (
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>NET COLLECTION</Text>
              <Text style={styles.summaryVal}>₹{(register.netCollection || 0).toLocaleString()}</Text>
            </View>
          )}
        </View>

        {/* 4. Credit Details */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>CREDIT DETAILS</Text>
          {register.creditEntries && register.creditEntries.length > 0 ? (
            register.creditEntries.map((c, idx) => (
              <View key={c.id || idx} style={styles.detailRow}>
                <Text style={styles.detailLabel}>
                  {idx + 1}. {c.partyName}
                </Text>
                <Text style={styles.detailValue}>₹{(c.amount || 0).toLocaleString()}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No credit entries recorded</Text>
          )}
        </View>

        {/* 5. Closing Info & Remarks */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>CLOSING INFORMATION</Text>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Manager</Text>
            <Text style={styles.detailValue}>{register.closingInfo?.manager || register.preparedBy || 'Manager'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Owner</Text>
            <Text style={styles.detailValue}>{register.closingInfo?.owner || 'Dwarkesh Petroleum'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Closing Time</Text>
            <Text style={styles.detailValue}>{register.closingInfo?.closingTime || '07:00 PM'}</Text>
          </View>
          {!!register.remarks && (
            <View style={{ marginTop: 12 }}>
              <Text style={styles.inputLabel}>Remarks:</Text>
              <Text style={{ color: '#444', fontStyle: 'italic', marginTop: 4 }}>{register.remarks}</Text>
            </View>
          )}
        </View>

        {register.status !== 'closed' && (
          <TouchableOpacity style={styles.closeBtn} onPress={handleCloseRegister}>
            <Text style={styles.closeBtnText}>Close Register</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* EDIT REGISTER MODAL */}
      <Modal visible={isEditing} animationType="slide" onRequestClose={() => setIsEditing(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#f5f6fa' }}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => setIsEditing(false)}>
              <Icon name="close" size={24} color="#1a237e" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Edit Register</Text>
            <TouchableOpacity onPress={handleSaveEdit} disabled={savingEdit}>
              {savingEdit ? <ActivityIndicator color="#1a237e" /> : <Icon name="check" size={28} color="#1a237e" />}
            </TouchableOpacity>
          </View>

          <ScrollView style={{ padding: 16 }}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>PUMP READINGS (P-1 to P-8)</Text>
              {editPumps.map((pump, idx) => (
                <View key={pump.pumpNumber || idx} style={styles.editPumpCard}>
                  <Text style={styles.pumpTitle}>{pump.pumpNumber}</Text>
                  <View style={styles.rowGrid}>
                    <View style={styles.gridCol}>
                      <Text style={styles.inputLabel}>Opening</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="numeric"
                        value={String(pump.openingReading)}
                        onChangeText={(t) => updatePumpField(idx, 'openingReading', t)}
                      />
                    </View>
                    <View style={styles.gridCol}>
                      <Text style={styles.inputLabel}>Closing</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="numeric"
                        value={String(pump.closingReading)}
                        onChangeText={(t) => updatePumpField(idx, 'closingReading', t)}
                      />
                    </View>
                  </View>
                </View>
              ))}
            </View>

            <TouchableOpacity style={styles.submitButton} onPress={handleSaveEdit} disabled={savingEdit}>
              <Text style={styles.submitButtonText}>Save Changes</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    marginTop: 10,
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
  },
  content: {
    flex: 1,
    padding: 16,
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  registerDateText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  registerMetaText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 11,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1a237e',
    marginBottom: 12,
  },
  pumpRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  pumpRowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pumpName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  pumpAmount: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2e7d32',
  },
  pumpMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  metricText: {
    fontSize: 12,
    color: '#666',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    fontSize: 14,
    color: '#444',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  summaryBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#e8eaf6',
    borderRadius: 8,
    padding: 14,
    marginTop: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#1a237e',
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  summaryVal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  emptyText: {
    color: '#888',
    fontStyle: 'italic',
    fontSize: 13,
    marginVertical: 8,
  },
  closeBtn: {
    backgroundColor: '#f44336',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 24,
  },
  closeBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  editPumpCard: {
    backgroundColor: '#f5f6fa',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  pumpTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1a237e',
    marginBottom: 6,
  },
  rowGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  gridCol: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 11,
    color: '#666',
    marginBottom: 2,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 13,
    backgroundColor: '#fff',
  },
  submitButton: {
    backgroundColor: '#1a237e',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default RegisterDetailScreen;