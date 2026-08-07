import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import { getMetaData } from './firestoreService';

export { auth, firestore };

export const seedDatabase = async () => {
  try {
    const meta = getMetaData();
    // 1. Seed Tanks
    const tanksSnap = await firestore().collection('tanks').limit(1).get();
    if (tanksSnap.empty) {
      const defaultTanks = [
        { name: 'Tank 1 - Petrol', fuelType: 'Petrol', capacity: 20000, currentStock: 15200 },
        { name: 'Tank 2 - Diesel', fuelType: 'Diesel', capacity: 25000, currentStock: 18400 },
        { name: 'Tank 3 - CNG', fuelType: 'CNG', capacity: 10000, currentStock: 4800 },
      ];
      for (const tank of defaultTanks) {
        await firestore().collection('tanks').add({ ...tank, ...meta });
      }
      console.log('Tanks seeded successfully');
    }

    // 2. Seed Employees
    const employeesSnap = await firestore().collection('employees').limit(1).get();
    if (employeesSnap.empty) {
      const defaultEmployees = [
        {
          name: 'John Doe',
          role: 'Attendant',
          phone: '9876543220',
          email: 'john@petrolium.com',
          address: '123 Main St',
          joiningDate: '2025-01-10',
          salary: 15000,
          status: 'active',
          shift: 'Morning',
        },
        {
          name: 'Jane Smith',
          role: 'Cashier',
          phone: '9876543221',
          email: 'jane@petrolium.com',
          address: '456 Oak Ave',
          joiningDate: '2025-03-15',
          salary: 18000,
          status: 'active',
          shift: 'Evening',
        },
      ];
      for (const emp of defaultEmployees) {
        await firestore().collection('employees').add({ ...emp, ...meta });
      }
      console.log('Employees seeded successfully');
    }

    // 3. Seed Pump Readings
    const readingsSnap = await firestore().collection('pumpReadings').limit(1).get();
    if (readingsSnap.empty) {
      const defaultReadings = [
        {
          pumpNumber: 'P-01',
          fuelType: 'Petrol',
          openingReading: 12450,
          closingReading: 12780,
          totalSales: 330,
          date: '2026-06-22',
          time: '09:00 AM',
          status: 'verified',
        },
        {
          pumpNumber: 'P-02',
          fuelType: 'Diesel',
          openingReading: 8950,
          closingReading: 9160,
          totalSales: 210,
          date: '2026-06-22',
          time: '09:15 AM',
          status: 'pending',
        },
      ];
      for (const reading of defaultReadings) {
        await firestore().collection('pumpReadings').add({ ...reading, ...meta });
      }
      console.log('Pump readings seeded successfully');
    }

    // 4. Seed Credit Parties
    const partiesSnap = await firestore().collection('creditParties').limit(1).get();
    if (partiesSnap.empty) {
      const defaultParties = [
        {
          name: 'Rajesh Transport',
          phone: '9876543210',
          address: 'Transport Yard 4',
          balance: 45000,
          totalCredit: 75000,
          totalPaid: 30000,
          status: 'active',
          type: 'debtor',
        },
        {
          name: 'Singh Logistics',
          phone: '9876543211',
          address: 'Cargo Hub 2',
          balance: 28000,
          totalCredit: 50000,
          totalPaid: 22000,
          status: 'active',
          type: 'debtor',
        },
        {
          name: 'Hindustan Petroleum Corp',
          phone: '18002333555',
          address: 'Corporate HQ',
          balance: 80000,
          totalCredit: 500000,
          totalPaid: 420000,
          status: 'active',
          type: 'creditor',
        },
        {
          name: 'Indian Oil Corporation',
          phone: '18002333999',
          address: 'Refinery Link Road',
          balance: 0,
          totalCredit: 800000,
          totalPaid: 800000,
          status: 'active',
          type: 'creditor',
        },
      ];
      for (const party of defaultParties) {
        await firestore().collection('creditParties').add({ ...party, ...meta });
      }
      console.log('Credit parties seeded successfully');
    }

    // 5. Seed Payment Collections
    const paymentCollectionsSnap = await firestore().collection('paymentCollections').limit(1).get();
    if (paymentCollectionsSnap.empty) {
      const defaultPayments = [
        { date: '2026-06-22', time: '10:00 AM', amount: 25000, mode: 'Cash', status: 'collected', collectedBy: 'Manager' },
        { date: '2026-06-22', time: '11:30 AM', amount: 15800, mode: 'UPI', status: 'pending', collectedBy: 'Manager' },
      ];
      for (const pay of defaultPayments) {
        await firestore().collection('paymentCollections').add({ ...pay, ...meta });
      }
    }

    // 6. Seed Expenses
    const expensesSnap = await firestore().collection('expenses').limit(1).get();
    if (expensesSnap.empty) {
      const defaultExpenses = [
        { date: '2026-06-22', category: 'Electricity', amount: 8500, description: 'Monthly bill', paymentMode: 'Cash' },
        { date: '2026-06-21', category: 'Maintenance', amount: 3500, description: 'Pump repair', paymentMode: 'UPI' },
      ];
      for (const exp of defaultExpenses) {
        await firestore().collection('expenses').add({ ...exp, ...meta });
      }
    }

    // 7. Seed Adjustments
    const adjustmentsSnap = await firestore().collection('adjustments').limit(1).get();
    if (adjustmentsSnap.empty) {
      const defaultAdjustments = [
        { date: '2026-06-22', type: 'addition', reason: 'Cash deposit', amount: 10000, status: 'approved', approvedBy: 'Admin' },
        { date: '2026-06-21', type: 'deduction', reason: 'Shortage', amount: 500, status: 'pending', approvedBy: 'Manager' },
      ];
      for (const adj of defaultAdjustments) {
        await firestore().collection('adjustments').add({ ...adj, ...meta });
      }
    }

    // 8. Seed Registers
    const registersSnap = await firestore().collection('registers').limit(1).get();
    if (registersSnap.empty) {
      const defaultRegisters = [
        {
          date: '2026-06-22',
          shift: 'Morning',
          openingCash: 25000,
          closingCash: 87600,
          totalSales: 65400,
          totalExpenses: 2800,
          netCollection: 62600,
          status: 'open',
          openingReading: 12450,
          closingReading: 12780,
          notes: 'Regular day with good sales',
        },
        {
          date: '2026-06-21',
          shift: 'Evening',
          openingCash: 20000,
          closingCash: 66600,
          totalSales: 48750,
          totalExpenses: 2150,
          netCollection: 46600,
          status: 'closed',
          openingReading: 12000,
          closingReading: 12450,
          notes: 'Smooth shift',
        },
        {
          date: '2026-06-20',
          shift: 'Full Day',
          openingCash: 30000,
          closingCash: 139200,
          totalSales: 114150,
          totalExpenses: 4950,
          netCollection: 109200,
          status: 'closed',
          openingReading: 11000,
          closingReading: 12000,
          notes: 'High volume weekend',
        },
      ];

      for (const reg of defaultRegisters) {
        const docRef = await firestore().collection('registers').add({ ...reg, ...meta });

        // Add sub-collection entries for the first register
        if (reg.shift === 'Morning') {
          const entries = [
            {
              time: '09:30 AM',
              vehicleNumber: 'MH-01-AB-1234',
              fuelType: 'Petrol',
              liters: 25.5,
              amount: 1785,
              paymentMode: 'Cash',
            },
            {
              time: '09:45 AM',
              vehicleNumber: 'MH-02-CD-5678',
              fuelType: 'Diesel',
              liters: 40.0,
              amount: 3600,
              paymentMode: 'UPI',
            },
            {
              time: '10:15 AM',
              vehicleNumber: 'MH-03-EF-9012',
              fuelType: 'Petrol',
              liters: 12.0,
              amount: 840,
              paymentMode: 'Card',
            },
            {
              time: '10:30 AM',
              vehicleNumber: 'MH-04-GH-3456',
              fuelType: 'CNG',
              liters: 8.5,
              amount: 680,
              paymentMode: 'HP Pay',
            },
            {
              time: '11:00 AM',
              vehicleNumber: 'MH-05-IJ-7890',
              fuelType: 'Diesel',
              liters: 55.0,
              amount: 4950,
              paymentMode: 'Credit',
            },
          ];
          for (const entry of entries) {
            await docRef.collection('entries').add(entry);
          }
        }
      }
      console.log('Registers and entries seeded successfully');
    }
  } catch (error) {
    console.error('Error seeding database:', error);
  }
};
