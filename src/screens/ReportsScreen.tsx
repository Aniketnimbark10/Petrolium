// src/screens/ReportsScreen.tsx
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
import { LineChart, PieChart } from 'react-native-chart-kit';
import { firestore } from '../services/firebase';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ReportsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [selectedPeriod, setSelectedPeriod] = useState('weekly');
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({
    totalSales: 0,
    totalOrders: 0,
  });

  const [salesData, setSalesData] = useState<{
    labels: string[];
    datasets: { data: number[] }[];
  }>({
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [{ data: [0, 0, 0, 0, 0, 0, 0] }],
  });

  const [paymentDistribution, setPaymentDistribution] = useState<any[]>([]);

  const isFocused = useIsFocused();

  useEffect(() => {
    if (!isFocused) return;

    // Fetch registers for sales trends & metrics
    const unsubRegisters = firestore()
      .collection('registers')
      .orderBy('date', 'desc')
      .onSnapshot((snapshot) => {
        if (!snapshot) return;

        let totalSales = 0;
        let totalOrders = 0;
        const list: any[] = [];

        snapshot.forEach((doc) => {
          const data = doc.data();
          totalSales += Number(data.totalSales || 0);
          totalOrders += Number(data.entries || 0);
          list.push({ id: doc.id, ...data });
        });

        setTotals({
          totalSales,
          totalOrders,
        });

        // Generate sales chart data from last 7 registers in chronological order
        const recentRegs = list.slice(0, 7).reverse();
        if (recentRegs.length > 0) {
          const labels = recentRegs.map((r) => {
            const parts = r.date.split('-');
            return `${parts[1]}/${parts[2]}`; // MM/DD
          });
          const data = recentRegs.map((r) => r.totalSales || 0);
          setSalesData({
            labels,
            datasets: [{ data }],
          });
        }
        setLoading(false);
      }, (err) => {
        console.error(err);
        setLoading(false);
      });

    // Fetch payments for payment method distribution
    const unsubPayments = firestore()
      .collection('paymentCollections')
      .onSnapshot((snapshot) => {
        if (!snapshot) return;

        let cash = 0;
        let upi = 0;
        let card = 0;
        let hpPay = 0;
        let dtPlus = 0;

        snapshot.forEach((doc) => {
          const data = doc.data();
          const amount = Number(data.amount || 0);
          switch (data.mode) {
            case 'Cash':
              cash += amount;
              break;
            case 'UPI':
              upi += amount;
              break;
            case 'Card':
              card += amount;
              break;
            case 'HP Pay':
              hpPay += amount;
              break;
            case 'DT Plus':
              dtPlus += amount;
              break;
            default:
              cash += amount;
          }
        });

        setPaymentDistribution([
          { name: 'Cash', amount: cash, color: '#4caf50', legendFontColor: '#333' },
          { name: 'UPI', amount: upi, color: '#2196f3', legendFontColor: '#333' },
          { name: 'ATM/Card', amount: card, color: '#9c27b0', legendFontColor: '#333' },
          { name: 'HP Pay', amount: hpPay, color: '#ff9800', legendFontColor: '#333' },
          { name: 'DT Plus', amount: dtPlus, color: '#e91e63', legendFontColor: '#333' },
        ].filter(item => item.amount > 0)); // Only show modes with actual transactions
      });

    return () => {
      unsubRegisters();
      unsubPayments();
    };
  }, [isFocused]);

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1a237e" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading reports...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="arrow-back" size={24} color="#1a237e" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Reports</Text>
        </View>
        <TouchableOpacity style={styles.exportButton}>
          <Icon name="file-download" size={24} color="#1a237e" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={styles.periodSelector}>
          {['daily', 'weekly', 'monthly', 'yearly'].map((period) => (
            <TouchableOpacity
              key={period}
              style={[
                styles.periodButton,
                selectedPeriod === period && styles.periodButtonActive,
              ]}
              onPress={() => setSelectedPeriod(period)}
            >
              <Text
                style={[
                  styles.periodText,
                  selectedPeriod === period && styles.periodTextActive,
                ]}
              >
                {period.charAt(0).toUpperCase() + period.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total Sales</Text>
            <Text style={styles.statValue}>₹{totals.totalSales.toLocaleString()}</Text>
            <View style={styles.statTrend}>
              <Icon name="trending-up" size={16} color="#4caf50" />
              <Text style={styles.statTrendText}>+15.2%</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total Entries</Text>
            <Text style={styles.statValue}>{totals.totalOrders}</Text>
            <View style={styles.statTrend}>
              <Icon name="trending-up" size={16} color="#4caf50" />
              <Text style={styles.statTrendText}>+8.7%</Text>
            </View>
          </View>
        </View>

        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Sales Trend</Text>
          {salesData.labels.length > 0 && (
            <LineChart
              data={salesData}
              width={Dimensions.get('window').width - 48}
              height={200}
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
              style={styles.chart}
            />
          )}
        </View>

        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Payment Distribution</Text>
          {paymentDistribution.length > 0 ? (
            <PieChart
              data={paymentDistribution}
              width={Dimensions.get('window').width - 48}
              height={180}
              chartConfig={{
                color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              }}
              accessor="amount"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          ) : (
            <Text style={{ textAlign: 'center', color: '#666', marginVertical: 20 }}>No transaction data available</Text>
          )}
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
    paddingTop: 20,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    marginTop: 10
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  exportButton: {
    padding: 8,
  },
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 1,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    marginHorizontal: 4,
  },
  periodButtonActive: {
    backgroundColor: '#1a237e',
  },
  periodText: {
    fontSize: 14,
    color: '#666',
  },
  periodTextActive: {
    color: '#ffffff',
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 12,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a237e',
    marginBottom: 4,
  },
  statTrend: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statTrendText: {
    fontSize: 12,
    color: '#4caf50',
    marginLeft: 4,
  },
  chartContainer: {
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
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
});

export default ReportsScreen;