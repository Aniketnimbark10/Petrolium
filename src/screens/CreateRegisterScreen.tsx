// src/screens/CreateRegisterScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, PumpSalesItem, CreditDetailEntry } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import auth from '@react-native-firebase/auth';
import { showToast } from '../utils/toast';
import { addDocument } from '../services/firestoreService';
import {
  calculateDayFromDate,
  computePumpSalesItem,
  computeGrandTotalSales,
  computeTotalCollection,
  computeTotalExpense,
  computeNetCashInHand,
  validateRegisterForm,
  saveRegisterDraft,
  loadRegisterDraft,
  clearRegisterDraft,
} from '../services/registerService';

type CreateRegisterScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'CreateRegister'>;
};

const DEFAULT_PUMPS = ['P-1', 'P-2', 'P-3', 'P-4', 'P-5', 'P-6', 'P-7', 'P-8'];

const CreateRegisterScreen: React.FC<CreateRegisterScreenProps> = ({ navigation }) => {
  const currentUser = auth().currentUser;
  const userDisplayName = currentUser?.displayName || (currentUser?.email ? currentUser.email.split('@')[0] : 'User');

  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'pumps' | 'collection' | 'expenses' | 'credit' | 'closing'>('pumps');

  // 1. Header Information
  const todayStr = new Date().toISOString().split('T')[0];
  const [pageNo, setPageNo] = useState('1');
  const [registerNo, setRegisterNo] = useState(`REG-${Date.now().toString().slice(-6)}`);
  const [date, setDate] = useState(todayStr);
  const [day, setDay] = useState(calculateDayFromDate(todayStr));
  const [shift, setShift] = useState<'Morning' | 'Evening' | 'Night' | 'Full Day'>('Morning');
  const [preparedBy, setPreparedBy] = useState(userDisplayName.charAt(0).toUpperCase() + userDisplayName.slice(1));

  // 2. Pump Sales Summary (P-1 to P-8)
  const [pumps, setPumps] = useState<PumpSalesItem[]>(
    DEFAULT_PUMPS.map((p) => ({
      pumpNumber: p,
      openingReading: 0,
      closingReading: 0,
      meterSales: 0,
      testing: 0,
      netSales: 0,
      rate: 95.5, // Default fuel rate
      amount: 0,
    }))
  );

  // 3. Payment Collection
  const [paymentCollection, setPaymentCollection] = useState({
    cash: '0',
    upi: '0',
    atmCard: '0',
    hpPay: '0',
    dtPlus: '0',
  });

  // 4. Expenses & Adjustments
  const [expensesBreakdown, setExpensesBreakdown] = useState({
    returnAmt: '0',
    staffExpense: '0',
    officeExpense: '0',
    miscExpense: '0',
  });

  // 5. Cash Calculation Additions
  const [addOilSales, setAddOilSales] = useState('0');

  // 6. Credit Details
  const [creditEntries, setCreditEntries] = useState<CreditDetailEntry[]>([]);
  const [creditPartyInput, setCreditPartyInput] = useState('');
  const [creditAmountInput, setCreditAmountInput] = useState('');

  // 7. Remarks
  const [remarks, setRemarks] = useState('');

  // 8. Closing Info
  const [cashier, setCashier] = useState('');
  const [manager, setManager] = useState(userDisplayName);
  const [owner, setOwner] = useState('Dwarkesh Petroleum');
  const [closingTime, setClosingTime] = useState(
    new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  );

  // Auto-update Day when Date changes
  useEffect(() => {
    setDay(calculateDayFromDate(date));
  }, [date]);

  // Restore Draft on Mount
  useEffect(() => {
    const restoreDraft = async () => {
      const draft = await loadRegisterDraft();
      if (draft) {
        if (draft.pageNo) setPageNo(draft.pageNo);
        if (draft.registerNo) setRegisterNo(draft.registerNo);
        if (draft.date) setDate(draft.date);
        if (draft.shift) setShift(draft.shift);
        if (draft.preparedBy) setPreparedBy(draft.preparedBy);
        if (draft.pumps) setPumps(draft.pumps);
        if (draft.paymentCollection) setPaymentCollection(draft.paymentCollection);
        if (draft.expensesBreakdown) setExpensesBreakdown(draft.expensesBreakdown);
        if (draft.addOilSales) setAddOilSales(draft.addOilSales);
        if (draft.creditEntries) setCreditEntries(draft.creditEntries);
        if (draft.remarks) setRemarks(draft.remarks);
        if (draft.cashier) setCashier(draft.cashier);
        if (draft.manager) setManager(draft.manager);
        if (draft.owner) setOwner(draft.owner);
        if (draft.closingTime) setClosingTime(draft.closingTime);
        showToast.info('Draft Restored', 'Your previous register draft has been loaded');
      }
    };
    restoreDraft();
  }, []);

  // Save Draft on Form State Change
  useEffect(() => {
    const draftData = {
      pageNo,
      registerNo,
      date,
      shift,
      preparedBy,
      pumps,
      paymentCollection,
      expensesBreakdown,
      addOilSales,
      creditEntries,
      remarks,
      cashier,
      manager,
      owner,
      closingTime,
    };
    saveRegisterDraft(draftData);
  }, [
    pageNo,
    registerNo,
    date,
    shift,
    preparedBy,
    pumps,
    paymentCollection,
    expensesBreakdown,
    addOilSales,
    creditEntries,
    remarks,
    cashier,
    manager,
    owner,
    closingTime,
  ]);

  // Reactive Calculations
  const grandTotalSales = computeGrandTotalSales(pumps);

  const totalCreditAmount = creditEntries.reduce((sum, c) => sum + (c.amount || 0), 0);

  const parsedCash = parseFloat(paymentCollection.cash) || 0;
  const parsedUpi = parseFloat(paymentCollection.upi) || 0;
  const parsedAtm = parseFloat(paymentCollection.atmCard) || 0;
  const parsedHpPay = parseFloat(paymentCollection.hpPay) || 0;
  const parsedDtPlus = parseFloat(paymentCollection.dtPlus) || 0;

  const totalCollection = computeTotalCollection({
    cash: parsedCash,
    upi: parsedUpi,
    atmCard: parsedAtm,
    hpPay: parsedHpPay,
    dtPlus: parsedDtPlus,
    credit: totalCreditAmount,
  });

  const parsedReturn = parseFloat(expensesBreakdown.returnAmt) || 0;
  const parsedStaff = parseFloat(expensesBreakdown.staffExpense) || 0;
  const parsedOffice = parseFloat(expensesBreakdown.officeExpense) || 0;
  const parsedMisc = parseFloat(expensesBreakdown.miscExpense) || 0;

  const totalExpense = computeTotalExpense({
    returnAmt: parsedReturn,
    staffExpense: parsedStaff,
    officeExpense: parsedOffice,
    miscExpense: parsedMisc,
  });

  const parsedOilSales = parseFloat(addOilSales) || 0;

  const netCashInHand = computeNetCashInHand(
    grandTotalSales,
    parsedUpi,
    parsedAtm,
    totalCreditAmount,
    totalExpense,
    parsedOilSales
  );

  // Pump Row Updates
  const updatePumpField = (
    index: number,
    field: 'openingReading' | 'closingReading' | 'testing' | 'rate',
    valueStr: string
  ) => {
    const val = parseFloat(valueStr) || 0;
    const newPumps = [...pumps];
    const current = newPumps[index];

    let opening = field === 'openingReading' ? val : current.openingReading;
    let closing = field === 'closingReading' ? val : current.closingReading;
    let testing = field === 'testing' ? val : current.testing;
    let rate = field === 'rate' ? val : current.rate;

    newPumps[index] = computePumpSalesItem(opening, closing, testing, rate, current.pumpNumber);
    setPumps(newPumps);
  };

  // Add Credit Entry
  const handleAddCreditEntry = () => {
    if (!creditPartyInput.trim()) {
      showToast.error('Error', 'Please enter party name');
      return;
    }
    const amt = parseFloat(creditAmountInput) || 0;
    if (amt <= 0) {
      showToast.error('Error', 'Please enter a valid amount');
      return;
    }

    const newEntry: CreditDetailEntry = {
      id: `CR-${Date.now()}`,
      partyName: creditPartyInput.trim(),
      amount: amt,
    };

    setCreditEntries([...creditEntries, newEntry]);
    setCreditPartyInput('');
    setCreditAmountInput('');
    showToast.success('Success', 'Credit party entry added');
  };

  // Remove Credit Entry
  const handleRemoveCreditEntry = (id: string) => {
    setCreditEntries(creditEntries.filter((c) => c.id !== id));
    showToast.info('Deleted', 'Credit entry removed');
  };

  // Form Submission
  const handleSubmit = async () => {
    // Validate
    const valResult = validateRegisterForm({ pumps, creditEntries });
    if (!valResult.valid) {
      showToast.error('Validation Error', valResult.error || 'Please correct errors before saving');
      return;
    }

    setLoading(true);
    try {
      const fullRegisterData = {
        pageNo,
        registerNo,
        date,
        day,
        shift,
        preparedBy,

        // Pump Summary
        pumps,
        grandTotalSales,

        // Payment Collection
        paymentCollection: {
          cash: parsedCash,
          upi: parsedUpi,
          atmCard: parsedAtm,
          hpPay: parsedHpPay,
          dtPlus: parsedDtPlus,
          credit: totalCreditAmount,
          totalCollection,
        },

        // Expenses
        expensesBreakdown: {
          returnAmt: parsedReturn,
          staffExpense: parsedStaff,
          officeExpense: parsedOffice,
          miscExpense: parsedMisc,
          totalExpense,
        },

        // Cash Calculation
        cashCalculation: {
          totalSales: grandTotalSales,
          lessUpi: parsedUpi,
          lessAtmCard: parsedAtm,
          lessCredit: totalCreditAmount,
          lessExpenses: totalExpense,
          addOilSales: parsedOilSales,
          netCashInHand,
        },

        // Credit Details
        creditEntries,

        // Remarks
        remarks,

        // Closing Info
        closingInfo: {
          cashier,
          manager,
          owner,
          closingTime,
        },

        // Top-level legacy fields for backwards compatibility
        openingCash: parsedCash,
        closingCash: netCashInHand,
        totalSales: grandTotalSales,
        totalExpenses: totalExpense,
        netCollection: netCashInHand,
        status: 'closed',
        entriesCount: creditEntries.length,
      };

      await addDocument('registers', fullRegisterData);
      await clearRegisterDraft();

      showToast.success('Success', 'Daily Sales Register saved successfully to Firebase!');
      navigation.goBack();
    } catch (err) {
      console.error('Save register error:', err);
      showToast.error('Error', 'Failed to save Daily Sales Register');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#1a237e" />
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.headerTitle}>Daily Sales Register</Text>
          <Text style={styles.headerSubtitle}>Dwarkesh Petroleum</Text>
        </View>
        <TouchableOpacity onPress={handleSubmit} disabled={loading}>
          {loading ? (
            <ActivityIndicator size="small" color="#1a237e" />
          ) : (
            <Icon name="check" size={28} color="#1a237e" />
          )}
        </TouchableOpacity>
      </View>

      {/* Section Tabs */}
      <View style={styles.tabBar}>
        {[
          { id: 'pumps', label: 'Pumps (P1-P8)' },
          { id: 'collection', label: 'Collection' },
          { id: 'expenses', label: 'Expenses' },
          { id: 'credit', label: 'Credit' },
          { id: 'closing', label: 'Closing' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tabItem, activeTab === tab.id && styles.tabItemActive]}
            onPress={() => setActiveTab(tab.id as any)}
          >
            <Text style={[styles.tabText, activeTab === tab.id && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header Metadata Section (Shown across all tabs) */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Header Information</Text>
          <View style={styles.rowGrid}>
            <View style={styles.gridCol}>
              <Text style={styles.inputLabel}>Page No.</Text>
              <TextInput
                style={styles.input}
                value={pageNo}
                onChangeText={setPageNo}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.gridCol}>
              <Text style={styles.inputLabel}>Register No.</Text>
              <TextInput style={styles.input} value={registerNo} onChangeText={setRegisterNo} />
            </View>
          </View>

          <View style={styles.rowGrid}>
            <View style={styles.gridCol}>
              <Text style={styles.inputLabel}>Date (YYYY-MM-DD)</Text>
              <TextInput style={styles.input} value={date} onChangeText={setDate} />
            </View>
            <View style={styles.gridCol}>
              <Text style={styles.inputLabel}>Day (Auto)</Text>
              <TextInput style={[styles.input, styles.readOnlyInput]} value={day} editable={false} />
            </View>
          </View>

          <View style={styles.rowGrid}>
            <View style={styles.gridCol}>
              <Text style={styles.inputLabel}>Shift</Text>
              <View style={styles.shiftSelector}>
                {(['Morning', 'Evening', 'Night', 'Full Day'] as const).map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={[styles.shiftChip, shift === s && styles.shiftChipActive]}
                    onPress={() => setShift(s)}
                  >
                    <Text style={[styles.shiftChipText, shift === s && styles.shiftChipTextActive]}>
                      {s.charAt(0)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={styles.gridCol}>
              <Text style={styles.inputLabel}>Prepared By</Text>
              <TextInput style={styles.input} value={preparedBy} onChangeText={setPreparedBy} />
            </View>
          </View>
        </View>

        {/* TAB 1: PUMP SALES SUMMARY */}
        {activeTab === 'pumps' && (
          <View>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>PUMP SALES SUMMARY</Text>
              <Text style={styles.grandTotalHeader}>Grand Total: ₹{grandTotalSales.toLocaleString()}</Text>
            </View>

            {pumps.map((pump, idx) => (
              <View key={pump.pumpNumber} style={styles.pumpCard}>
                <View style={styles.pumpCardHeader}>
                  <Text style={styles.pumpTitle}>{pump.pumpNumber}</Text>
                  <Text style={styles.pumpAmount}>Amount: ₹{pump.amount.toLocaleString()}</Text>
                </View>

                <View style={styles.rowGrid}>
                  <View style={styles.gridCol}>
                    <Text style={styles.inputLabel}>Opening Reading</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={pump.openingReading ? String(pump.openingReading) : ''}
                      placeholder="0"
                      onChangeText={(t) => updatePumpField(idx, 'openingReading', t)}
                    />
                  </View>
                  <View style={styles.gridCol}>
                    <Text style={styles.inputLabel}>Closing Reading</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={pump.closingReading ? String(pump.closingReading) : ''}
                      placeholder="0"
                      onChangeText={(t) => updatePumpField(idx, 'closingReading', t)}
                    />
                  </View>
                </View>

                <View style={styles.rowGrid}>
                  <View style={styles.gridCol}>
                    <Text style={styles.inputLabel}>Meter Sales (Auto)</Text>
                    <Text style={styles.calculatedVal}>{pump.meterSales} L</Text>
                  </View>
                  <View style={styles.gridCol}>
                    <Text style={styles.inputLabel}>Testing (L)</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={pump.testing ? String(pump.testing) : ''}
                      placeholder="0"
                      onChangeText={(t) => updatePumpField(idx, 'testing', t)}
                    />
                  </View>
                </View>

                <View style={styles.rowGrid}>
                  <View style={styles.gridCol}>
                    <Text style={styles.inputLabel}>Net Sales (Auto)</Text>
                    <Text style={styles.calculatedVal}>{pump.netSales} L</Text>
                  </View>
                  <View style={styles.gridCol}>
                    <Text style={styles.inputLabel}>Fuel Rate (₹)</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={pump.rate ? String(pump.rate) : ''}
                      placeholder="95.5"
                      onChangeText={(t) => updatePumpField(idx, 'rate', t)}
                    />
                  </View>
                </View>
              </View>
            ))}

            <View style={styles.summaryBox}>
              <Text style={styles.summaryBoxLabel}>GRAND TOTAL SALES (₹)</Text>
              <Text style={styles.summaryBoxVal}>₹{grandTotalSales.toLocaleString()}</Text>
            </View>
          </View>
        )}

        {/* TAB 2: PAYMENT COLLECTION */}
        {activeTab === 'collection' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>PAYMENT COLLECTION</Text>

            <View style={styles.fieldRow}>
              <Text style={styles.fieldRowLabel}>Cash (₹)</Text>
              <TextInput
                style={styles.fieldRowInput}
                keyboardType="numeric"
                value={paymentCollection.cash}
                onChangeText={(t) => setPaymentCollection({ ...paymentCollection, cash: t })}
              />
            </View>

            <View style={styles.fieldRow}>
              <Text style={styles.fieldRowLabel}>UPI (₹)</Text>
              <TextInput
                style={styles.fieldRowInput}
                keyboardType="numeric"
                value={paymentCollection.upi}
                onChangeText={(t) => setPaymentCollection({ ...paymentCollection, upi: t })}
              />
            </View>

            <View style={styles.fieldRow}>
              <Text style={styles.fieldRowLabel}>ATM / Card (₹)</Text>
              <TextInput
                style={styles.fieldRowInput}
                keyboardType="numeric"
                value={paymentCollection.atmCard}
                onChangeText={(t) => setPaymentCollection({ ...paymentCollection, atmCard: t })}
              />
            </View>

            <View style={styles.fieldRow}>
              <Text style={styles.fieldRowLabel}>HP Pay (₹)</Text>
              <TextInput
                style={styles.fieldRowInput}
                keyboardType="numeric"
                value={paymentCollection.hpPay}
                onChangeText={(t) => setPaymentCollection({ ...paymentCollection, hpPay: t })}
              />
            </View>

            <View style={styles.fieldRow}>
              <Text style={styles.fieldRowLabel}>DT Plus (₹)</Text>
              <TextInput
                style={styles.fieldRowInput}
                keyboardType="numeric"
                value={paymentCollection.dtPlus}
                onChangeText={(t) => setPaymentCollection({ ...paymentCollection, dtPlus: t })}
              />
            </View>

            <View style={styles.fieldRow}>
              <Text style={styles.fieldRowLabel}>Credit (Auto from Credit Details)</Text>
              <Text style={styles.fieldRowVal}>₹{totalCreditAmount.toLocaleString()}</Text>
            </View>

            <View style={[styles.summaryBox, { marginTop: 16 }]}>
              <Text style={styles.summaryBoxLabel}>TOTAL COLLECTION (₹)</Text>
              <Text style={styles.summaryBoxVal}>₹{totalCollection.toLocaleString()}</Text>
            </View>
          </View>
        )}

        {/* TAB 3: EXPENSES & CASH CALCULATION */}
        {activeTab === 'expenses' && (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>EXPENSES & ADJUSTMENTS</Text>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldRowLabel}>Return (₹)</Text>
                <TextInput
                  style={styles.fieldRowInput}
                  keyboardType="numeric"
                  value={expensesBreakdown.returnAmt}
                  onChangeText={(t) => setExpensesBreakdown({ ...expensesBreakdown, returnAmt: t })}
                />
              </View>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldRowLabel}>Staff Expense (₹)</Text>
                <TextInput
                  style={styles.fieldRowInput}
                  keyboardType="numeric"
                  value={expensesBreakdown.staffExpense}
                  onChangeText={(t) => setExpensesBreakdown({ ...expensesBreakdown, staffExpense: t })}
                />
              </View>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldRowLabel}>Office Expense (₹)</Text>
                <TextInput
                  style={styles.fieldRowInput}
                  keyboardType="numeric"
                  value={expensesBreakdown.officeExpense}
                  onChangeText={(t) => setExpensesBreakdown({ ...expensesBreakdown, officeExpense: t })}
                />
              </View>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldRowLabel}>Misc. Expense (₹)</Text>
                <TextInput
                  style={styles.fieldRowInput}
                  keyboardType="numeric"
                  value={expensesBreakdown.miscExpense}
                  onChangeText={(t) => setExpensesBreakdown({ ...expensesBreakdown, miscExpense: t })}
                />
              </View>

              <View style={[styles.summaryBox, { marginTop: 12 }]}>
                <Text style={styles.summaryBoxLabel}>TOTAL EXPENSE (₹)</Text>
                <Text style={styles.summaryBoxVal}>₹{totalExpense.toLocaleString()}</Text>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>CASH CALCULATION</Text>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldRowLabel}>Total Sales</Text>
                <Text style={styles.fieldRowVal}>₹{grandTotalSales.toLocaleString()}</Text>
              </View>
              <View style={styles.fieldRow}>
                <Text style={styles.fieldRowLabel}>Less : UPI</Text>
                <Text style={[styles.fieldRowVal, { color: '#c62828' }]}>- ₹{parsedUpi.toLocaleString()}</Text>
              </View>
              <View style={styles.fieldRow}>
                <Text style={styles.fieldRowLabel}>Less : ATM / Card</Text>
                <Text style={[styles.fieldRowVal, { color: '#c62828' }]}>- ₹{parsedAtm.toLocaleString()}</Text>
              </View>
              <View style={styles.fieldRow}>
                <Text style={styles.fieldRowLabel}>Less : Credit</Text>
                <Text style={[styles.fieldRowVal, { color: '#c62828' }]}>- ₹{totalCreditAmount.toLocaleString()}</Text>
              </View>
              <View style={styles.fieldRow}>
                <Text style={styles.fieldRowLabel}>Less : Expenses</Text>
                <Text style={[styles.fieldRowVal, { color: '#c62828' }]}>- ₹{totalExpense.toLocaleString()}</Text>
              </View>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldRowLabel}>Add : Oil Sales (₹)</Text>
                <TextInput
                  style={styles.fieldRowInput}
                  keyboardType="numeric"
                  value={addOilSales}
                  onChangeText={setAddOilSales}
                />
              </View>

              <View style={[styles.summaryBox, { backgroundColor: '#e8f5e9', borderLeftColor: '#2e7d32' }]}>
                <Text style={[styles.summaryBoxLabel, { color: '#1b5e20' }]}>NET CASH IN HAND (₹)</Text>
                <Text style={[styles.summaryBoxVal, { color: '#2e7d32' }]}>₹{netCashInHand.toLocaleString()}</Text>
              </View>
            </View>
          </View>
        )}

        {/* TAB 4: CREDIT DETAILS */}
        {activeTab === 'credit' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>CREDIT DETAILS</Text>

            <View style={styles.addCreditBox}>
              <Text style={styles.inputLabel}>Add New Credit Record</Text>
              <View style={styles.rowGrid}>
                <TextInput
                  style={[styles.input, { flex: 2 }]}
                  placeholder="Party Name"
                  value={creditPartyInput}
                  onChangeText={setCreditPartyInput}
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Amount (₹)"
                  keyboardType="numeric"
                  value={creditAmountInput}
                  onChangeText={setCreditAmountInput}
                />
                <TouchableOpacity style={styles.addCreditBtn} onPress={handleAddCreditEntry}>
                  <Icon name="add" size={24} color="#ffffff" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.creditTable}>
              <View style={styles.creditHeaderRow}>
                <Text style={[styles.creditCellHeader, { width: 40 }]}>Sr.</Text>
                <Text style={[styles.creditCellHeader, { flex: 1 }]}>Party Name</Text>
                <Text style={[styles.creditCellHeader, { width: 90, textAlign: 'right' }]}>Amount (₹)</Text>
                <Text style={{ width: 40 }} />
              </View>

              {creditEntries.length === 0 ? (
                <Text style={styles.emptyText}>No credit records added yet</Text>
              ) : (
                creditEntries.map((item, idx) => (
                  <View key={item.id} style={styles.creditRow}>
                    <Text style={[styles.creditCell, { width: 40 }]}>{idx + 1}</Text>
                    <Text style={[styles.creditCell, { flex: 1, fontWeight: '600' }]}>{item.partyName}</Text>
                    <Text style={[styles.creditCell, { width: 90, textAlign: 'right' }]}>
                      ₹{item.amount.toLocaleString()}
                    </Text>
                    <TouchableOpacity
                      style={{ width: 40, alignItems: 'center' }}
                      onPress={() => handleRemoveCreditEntry(item.id)}
                    >
                      <Icon name="delete" size={20} color="#c62828" />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>

            <View style={[styles.summaryBox, { marginTop: 16 }]}>
              <Text style={styles.summaryBoxLabel}>TOTAL CREDIT (₹)</Text>
              <Text style={styles.summaryBoxVal}>₹{totalCreditAmount.toLocaleString()}</Text>
            </View>
          </View>
        )}

        {/* TAB 5: CLOSING INFO & REMARKS */}
        {activeTab === 'closing' && (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>REMARKS</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter register remarks / notes..."
                placeholderTextColor="#888888"
                multiline
                numberOfLines={4}
                value={remarks}
                onChangeText={setRemarks}
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>CLOSING INFORMATION</Text>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldRowLabel}>Cashier</Text>
                <TextInput style={styles.fieldRowInput} value={cashier} onChangeText={setCashier} placeholder="Cashier Name" placeholderTextColor="#888888" />
              </View>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldRowLabel}>Manager</Text>
                <TextInput style={styles.fieldRowInput} value={manager} onChangeText={setManager} placeholder="Manager Name" placeholderTextColor="#888888" />
              </View>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldRowLabel}>Owner</Text>
                <TextInput style={styles.fieldRowInput} value={owner} onChangeText={setOwner} placeholder="Owner Name" placeholderTextColor="#888888" />
              </View>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldRowLabel}>Closing Time</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <TextInput style={[styles.fieldRowInput, { flex: 1 }]} value={closingTime} onChangeText={setClosingTime} />
                  <TouchableOpacity
                    style={styles.timeNowBtn}
                    onPress={() =>
                      setClosingTime(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }))
                    }
                  >
                    <Icon name="access-time" size={18} color="#1a237e" />
                    <Text style={styles.timeNowText}>Now</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.submitButtonText}>Save Daily Sales Register</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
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
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tabItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  tabItemActive: {
    backgroundColor: '#1a237e',
  },
  tabText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#666',
  },
  tabTextActive: {
    color: '#ffffff',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a237e',
    marginBottom: 12,
  },
  rowGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
  },
  gridCol: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#444',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d0d0d0',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: '#333',
    backgroundColor: '#fafafa',
  },
  readOnlyInput: {
    backgroundColor: '#eef0f5',
    color: '#1a237e',
    fontWeight: '600',
  },
  shiftSelector: {
    flexDirection: 'row',
    gap: 4,
  },
  shiftChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#f0f0f0',
  },
  shiftChipActive: {
    backgroundColor: '#1a237e',
  },
  shiftChipText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  shiftChipTextActive: {
    color: '#ffffff',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  grandTotalHeader: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2e7d32',
  },
  pumpCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#1a237e',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  pumpCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  pumpTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  pumpAmount: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2e7d32',
  },
  calculatedVal: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1a237e',
    paddingVertical: 8,
  },
  summaryBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#e8eaf6',
    borderRadius: 10,
    padding: 16,
    borderLeftWidth: 5,
    borderLeftColor: '#1a237e',
    marginVertical: 12,
  },
  summaryBoxLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  summaryBoxVal: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  fieldRowLabel: {
    fontSize: 14,
    color: '#444',
    flex: 1,
  },
  fieldRowInput: {
    width: 120,
    borderWidth: 1,
    borderColor: '#d0d0d0',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 14,
    textAlign: 'right',
    color: '#333',
    backgroundColor: '#fafafa',
  },
  fieldRowVal: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333',
  },
  addCreditBox: {
    backgroundColor: '#f5f6fa',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  addCreditBtn: {
    backgroundColor: '#1a237e',
    width: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  creditTable: {
    marginTop: 8,
  },
  creditHeaderRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    backgroundColor: '#e8eaf6',
    borderRadius: 6,
    paddingHorizontal: 8,
    marginBottom: 6,
  },
  creditCellHeader: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  creditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  creditCell: {
    fontSize: 14,
    color: '#333',
  },
  emptyText: {
    textAlign: 'center',
    color: '#888',
    marginVertical: 16,
    fontSize: 13,
  },
  textArea: {
    height: 90,
    textAlignVertical: 'top',
  },
  timeNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8eaf6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  timeNowText: {
    fontSize: 12,
    color: '#1a237e',
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#1a237e',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 32,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: 'bold',
  },
});

export default CreateRegisterScreen;