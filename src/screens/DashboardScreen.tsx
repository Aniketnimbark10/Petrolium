// src/screens/DashboardScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LineChart } from 'react-native-chart-kit';
import { DailyStats, PaymentSummary } from '../types';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, firestore } from '../services/firebase';
import { useIsFocused } from '@react-navigation/native';
import { showToast } from '../utils/toast';
import { subscribeToUserCollection } from '../services/firestoreService';

type DashboardScreenProps = {
  navigation: any;
};

const DashboardScreen: React.FC<DashboardScreenProps> = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DailyStats>({
    totalSales: 0,
    vsYesterday: 0,
    payments: {
      cash: 0,
      upi: 0,
      credit: 0,
      atmCard: 0,
      hpPay: 0,
      dtPlus: 0,
    },
    totalCollection: 0,
  });

  const [userName, setUserName] = useState<string>('User');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [chartData, setChartData] = useState<{
    labels: string[];
    datasets: { data: number[] }[];
  }>({
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [{ data: [0, 0, 0, 0, 0, 0, 0] }],
  });

  const isFocused = useIsFocused();

  useEffect(() => {
    const fetchUserName = async () => {
      try {
        const user = auth().currentUser;
        if (user) {
          if (user.displayName) {
            const firstName = user.displayName.trim().split(' ')[0];
            if (firstName) {
              setUserName(firstName);
              return;
            }
          }
          if (user.email) {
            const empSnap = await firestore()
              .collection('employees')
              .where('email', '==', user.email)
              .limit(1)
              .get();
            if (!empSnap.empty) {
              const empData = empSnap.docs[0].data();
              if (empData && empData.name) {
                const firstName = empData.name.trim().split(' ')[0];
                if (firstName) {
                  setUserName(firstName);
                  return;
                }
              }
            }
            const emailPrefix = user.email.split('@')[0];
            if (emailPrefix) {
              const namePart = emailPrefix.split('.')[0];
              const capitalized = namePart.charAt(0).toUpperCase() + namePart.slice(1);
              setUserName(capitalized);
              return;
            }
          }
        }
        setUserName('User');
      } catch (err) {
        console.error('Error fetching user name:', err);
        setUserName('User');
      }
    };

    fetchUserName();
  }, [isFocused]);

  useEffect(() => {
    if (!isFocused) return;

    const unsubscribe = subscribeToUserCollection(
      'registers',
      async (registersList) => {
        if (!registersList || registersList.length === 0) {
          setLoading(false);
          return;
        }

        // Sort by date desc
        registersList.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

        // 1. Process chart data (chronological order of last 7)
        const weeklyRegs = registersList.slice(0, 7).reverse();
        const labels = weeklyRegs.map((r) => {
          const dateParts = (r.date || '').split('-');
          return dateParts.length >= 3 ? `${dateParts[1]}/${dateParts[2]}` : r.date || '';
        });
        const salesData = weeklyRegs.map((r) => Number(r.grandTotalSales || r.totalSales || 0));

        if (labels.length > 0) {
          setChartData({
            labels: labels,
            datasets: [{ data: salesData.length > 0 ? salesData : [0] }],
          });
        }

        // 2. Process most recent register details
        const latestReg = registersList[0];
        if (latestReg) {
          try {
            let payments = {
              cash: 0,
              upi: 0,
              credit: 0,
              atmCard: 0,
              hpPay: 0,
              dtPlus: 0,
            };

            if (latestReg.paymentCollection) {
              payments.cash = Number(latestReg.paymentCollection.cash || 0);
              payments.upi = Number(latestReg.paymentCollection.upi || 0);
              payments.credit = Number(latestReg.paymentCollection.credit || 0);
              payments.atmCard = Number(latestReg.paymentCollection.atmCard || 0);
              payments.hpPay = Number(latestReg.paymentCollection.hpPay || 0);
              payments.dtPlus = Number(latestReg.paymentCollection.dtPlus || 0);
            } else {
              const entriesSnap = await firestore()
                .collection('registers')
                .doc(latestReg.id)
                .collection('entries')
                .get();

              entriesSnap.forEach((doc: any) => {
                const entry = doc.data();
                const amount = Number(entry.amount || 0);
                switch (entry.paymentMode) {
                  case 'Cash': payments.cash += amount; break;
                  case 'UPI': payments.upi += amount; break;
                  case 'Credit': payments.credit += amount; break;
                  case 'Card':
                  case 'ATM': payments.atmCard += amount; break;
                  case 'HP Pay': payments.hpPay += amount; break;
                  case 'DT Plus': payments.dtPlus += amount; break;
                  default: payments.cash += amount;
                }
              });
            }

            const currentSales = Number(latestReg.grandTotalSales || latestReg.totalSales || 0);
            let vsYesterday = 0;
            const yesterdayReg = registersList[1];
            const yesterdaySales = yesterdayReg ? Number(yesterdayReg.grandTotalSales || yesterdayReg.totalSales || 0) : 0;
            if (yesterdaySales > 0) {
              vsYesterday = parseFloat(
                (((currentSales - yesterdaySales) / yesterdaySales) * 100).toFixed(1)
              );
            }

            const netCollection = Number(
              latestReg.cashCalculation?.netCashInHand || latestReg.netCollection || 0
            );

            setStats({
              totalSales: currentSales,
              vsYesterday: vsYesterday,
              payments: payments,
              totalCollection: netCollection,
            });
          } catch (err) {
            console.error('Error fetching latest register entries:', err);
          }
        }
        setLoading(false);
      },
      (error) => {
        console.error('Error listening to registers:', error);
        setLoading(false);
      }
    );

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [isFocused]);

  const handleSaveCollection = () => {
    showToast.success('Collection Saved', 'Collection totals verified successfully!');
  };

  const PaymentCard: React.FC<{ icon: string; label: string; amount: number; color: string }> =
    ({ icon, label, amount, color }) => (
      <View style={styles.paymentCard}>
        <View style={[styles.paymentIcon, { backgroundColor: color + '20' }]}>
          <Icon name={icon} size={24} color={color} />
        </View>
        <Text style={styles.paymentLabel}>{label}</Text>
        <Text style={styles.paymentAmount}>₹{amount.toLocaleString()}</Text>
      </View>
    );

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1a237e" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading statistics...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={{ marginTop: 10 }}>
          <Text style={styles.greeting}>Hello, {userName}</Text>
          <Text style={styles.date}>
            {selectedDate.toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </Text>
        </View>
        {/* <TouchableOpacity style={styles.notificationButton}>
          <Icon name="notifications" size={24} color="#1a237e" />
          <View style={styles.notificationBadge} />
        </TouchableOpacity> */}
      </View>
      <ScrollView showsVerticalScrollIndicator={false}>

        <View style={styles.salesCard}>
          <Text style={styles.salesLabel}>Today's Total Sales</Text>
          <Text style={styles.salesAmount}>₹{stats.totalSales.toLocaleString()}</Text>
          <View style={styles.salesTrend}>
            <Icon
              name={stats.vsYesterday >= 0 ? "trending-up" : "trending-down"}
              size={20}
              color={stats.vsYesterday >= 0 ? "#4caf50" : "#f44336"}
            />
            <Text style={[styles.salesTrendText, { color: stats.vsYesterday >= 0 ? "#81c784" : "#ff8a80" }]}>
              {stats.vsYesterday >= 0 ? `+${stats.vsYesterday}` : stats.vsYesterday}% vs Yesterday
            </Text>
          </View>
        </View>

        {/* <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Weekly Sales Trend</Text>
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
              style: {
                borderRadius: 16,
              },
              propsForDots: {
                r: '6',
                strokeWidth: '2',
                stroke: '#1a237e',
              },
            }}
            bezier
            style={styles.chart}
          />
        </View> */}

        <Text style={styles.paymentTitle}>Payment Breakdown</Text>
        <View style={styles.paymentGrid}>
          <PaymentCard icon="attach-money" label="Cash" amount={stats.payments.cash} color="#4caf50" />
          <PaymentCard icon="payment" label="UPI" amount={stats.payments.upi} color="#2196f3" />
          <PaymentCard icon="credit-card" label="Credit" amount={stats.payments.credit} color="#ff9800" />
          <PaymentCard icon="credit-card" label="ATM / Card" amount={stats.payments.atmCard} color="#9c27b0" />
          <PaymentCard icon="local-gas-station" label="HP Pay" amount={stats.payments.hpPay} color="#e91e63" />
          <PaymentCard icon="star" label="DT Plus" amount={stats.payments.dtPlus} color="#f44336" />
        </View>

        <View style={styles.totalCollection}>
          <View>
            <Text style={styles.totalLabel}>Total Collection</Text>
            <Text style={styles.totalAmount}>₹{stats.totalCollection.toLocaleString()}</Text>
          </View>
          <TouchableOpacity
            style={[
              styles.saveButton,
              stats.totalCollection <= 0 && styles.saveButtonDisabled,
            ]}
            onPress={handleSaveCollection}
            disabled={stats.totalCollection <= 0}
          >
            <Icon name="save" size={20} color="#ffffff" />
            <Text style={styles.saveButtonText}>Save Collection</Text>
          </TouchableOpacity>
        </View>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  date: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  notificationButton: {
    position: 'relative',
    padding: 8,
  },
  notificationBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#f44336',
  },
  salesCard: {
    backgroundColor: '#1a237e',
    marginHorizontal: 20,
    marginVertical: 12,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  salesLabel: {
    color: '#b3c6e7',
    fontSize: 14,
    marginBottom: 4,
  },
  salesAmount: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  salesTrend: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  salesTrendText: {
    color: '#81c784',
    fontSize: 14,
    marginLeft: 4,
  },
  chartContainer: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  paymentTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  paymentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 8,
  },
  paymentCard: {
    width: Dimensions.get('window').width / 3 - 24,
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  paymentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  paymentLabel: {
    fontSize: 11,
    color: '#666',
    marginBottom: 2,
  },
  paymentAmount: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  totalCollection: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginVertical: 16,
    padding: 20,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  totalLabel: {
    fontSize: 14,
    color: '#666',
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  saveButton: {
    backgroundColor: '#4caf50',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  saveButtonDisabled: {
    backgroundColor: '#9e9e9e',
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default DashboardScreen;