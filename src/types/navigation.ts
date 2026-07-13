// src/types/navigation.ts
export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  MainTabs: undefined;

  
  
  // Daily Register
  CreateRegister: undefined;
  RegisterDetail: { registerId: string };
  
  // Pump Readings
  PumpReadingEntry: { pumpId?: string };
  
  // Payments
  PaymentCollection: undefined;
  Expenses: undefined;
  Adjustments: undefined;
  CreditParties: undefined;
  
  // Employee
  EmployeeManagement: undefined;
  AddEmployee: { employeeId?: string };
  
  // Others
  Reports: undefined;
  Profile: undefined;
  TankManagement: undefined;
};

export type TabParamList = {
  Dashboard: undefined;
  DailyRegister: undefined;
  PumpReadings: undefined;
  Payments: undefined;
  More: undefined;
};

// Types for data models
export interface PumpReading {
  id: string;
  pumpNumber: string;
  fuelType: string;
  openingReading: number;
  closingReading: number;
  totalSales: number;
  date: string;
  time: string;
  status: 'pending' | 'verified' | 'discrepancy';
}

export interface DailyRegister {
  id: string;
  date: string;
  shift: 'Morning' | 'Evening' | 'Night' | 'Full Day';
  openingCash: number;
  closingCash: number;
  totalSales: number;
  totalExpenses: number;
  netCollection: number;
  status: 'open' | 'closed';
  entries: RegisterEntry[];
}

export interface RegisterEntry {
  id: string;
  time: string;
  vehicleNumber: string;
  fuelType: string;
  liters: number;
  amount: number;
  paymentMode: 'Cash' | 'UPI' | 'Card' | 'HP Pay' | 'DT Plus' | 'Credit';
}

export interface PaymentCollection {
  id: string;
  date: string;
  time: string;
  amount: number;
  mode: 'Cash' | 'UPI' | 'Card' | 'HP Pay' | 'DT Plus';
  reference?: string;
  collectedBy: string;
  status: 'pending' | 'collected' | 'verified';
}

export interface Expense {
  id: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  paymentMode: 'Cash' | 'UPI' | 'Card';
  billNumber?: string;
  approvedBy?: string;
}

export interface Adjustment {
  id: string;
  date: string;
  type: 'addition' | 'deduction';
  reason: string;
  amount: number;
  approvedBy: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface CreditParty {
  id: string;
  name: string;
  phone: string;
  address: string;
  totalCredit: number;
  totalPaid: number;
  balance: number;
  status: 'active' | 'inactive';
  type?: 'debtor' | 'creditor';
}

export interface Employee {
  id: string;
  name: string;
  role: 'Manager' | 'Supervisor' | 'Attendant' | 'Cashier' | 'Cleaner';
  phone: string;
  email: string;
  address: string;
  joiningDate: string;
  salary: number;
  status: 'active' | 'inactive';
  shift: 'Morning' | 'Evening' | 'Night' | 'Rotational';
}

export interface FuelTank {
  id: string;
  name: string;
  fuelType: string;
  capacity: number; // in LTR
  currentStock: number; // in LTR
}