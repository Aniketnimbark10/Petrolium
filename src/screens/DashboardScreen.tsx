// src/screens/DashboardScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LineChart } from 'react-native-chart-kit';
import { DailyStats, PaymentSummary } from '../types';
import { SafeAreaView } from 'react-native-safe-area-context';

type DashboardScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Dashboard'>;
};

const DashboardScreen: React.FC<DashboardScreenProps> = ({ navigation }) => {
  const [stats, setStats] = useState<DailyStats>({
    totalSales: 125450,
    vsYesterday: 12.5,
    payments: {
      cash: 45780,
      upi: 25670,
      credit: 18900,
      atmCard: 12800,
      hpPay: 15400,
      dtPlus: 6900,
    },
    totalCollection: 125450,
  });

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [chartData, setChartData] = useState({
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [{ data: [85000, 92000, 105000, 98000, 125450, 118000, 110000] }],
  });

  const handleSaveCollection = () => {
    Alert.alert(
      'Save Collection',
      `Total Collection: ₹${stats.totalCollection.toLocaleString()}\n\nCash: ₹${stats.payments.cash.toLocaleString()}\nUPI: ₹${stats.payments.upi.toLocaleString()}\nCredit: ₹${stats.payments.credit.toLocaleString()}\nATM/Card: ₹${stats.payments.atmCard.toLocaleString()}\nHP Pay: ₹${stats.payments.hpPay.toLocaleString()}\nDT Plus: ₹${stats.payments.dtPlus.toLocaleString()}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Save',
          onPress: () => Alert.alert('Success', 'Collection saved successfully!'),
          style: 'default'
        },
      ]
    );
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

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={{ marginTop: 10 }}>
          <Text style={styles.greeting}>Hello, Manager</Text>
          <Text style={styles.date}>
            {selectedDate.toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </Text>
        </View>
        <TouchableOpacity style={styles.notificationButton}>
          <Icon name="notifications" size={24} color="#1a237e" />
          <View style={styles.notificationBadge} />
        </TouchableOpacity>
      </View>
      <ScrollView showsVerticalScrollIndicator={false}>

        <View style={styles.salesCard}>
          <Text style={styles.salesLabel}>Today's Total Sales</Text>
          <Text style={styles.salesAmount}>₹{stats.totalSales.toLocaleString()}</Text>
          <View style={styles.salesTrend}>
            <Icon name="trending-up" size={20} color="#4caf50" />
            <Text style={styles.salesTrendText}>
              {stats.vsYesterday}% vs Yesterday
            </Text>
          </View>
        </View>

        <View style={styles.chartContainer}>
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
        </View>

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
          <TouchableOpacity style={styles.saveButton} onPress={handleSaveCollection}>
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
  saveButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default DashboardScreen;