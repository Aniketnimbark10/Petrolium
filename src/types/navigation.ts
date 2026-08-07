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

export interface PumpSalesItem {
  pumpNumber: string;
  openingReading: number;
  closingReading: number;
  meterSales: number;
  testing: number;
  netSales: number;
  rate: number;
  amount: number;
}

export interface PaymentCollectionBreakdown {
  cash: number;
  upi: number;
  atmCard: number;
  hpPay: number;
  dtPlus: number;
  credit: number;
  totalCollection: number;
}

export interface ExpensesBreakdown {
  returnAmt: number;
  staffExpense: number;
  officeExpense: number;
  miscExpense: number;
  totalExpense: number;
}

export interface CashCalculation {
  totalSales: number;
  lessUpi: number;
  lessAtmCard: number;
  lessCredit: number;
  lessExpenses: number;
  addOilSales: number;
  netCashInHand: number;
}

export interface CreditDetailEntry {
  id: string;
  partyName: string;
  amount: number;
}

export interface ClosingInfo {
  cashier: string;
  manager: string;
  owner: string;
  closingTime: string;
}

export interface DailyRegister {
  id: string;
  pageNo?: string;
  registerNo?: string;
  date: string;
  day?: string;
  shift: 'Morning' | 'Evening' | 'Night' | 'Full Day';
  preparedBy?: string;
  
  pumps?: PumpSalesItem[];
  grandTotalSales?: number;
  
  paymentCollection?: PaymentCollectionBreakdown;
  expensesBreakdown?: ExpensesBreakdown;
  cashCalculation?: CashCalculation;
  creditEntries?: CreditDetailEntry[];
  remarks?: string;
  closingInfo?: ClosingInfo;

  openingCash: number;
  closingCash: number;
  totalSales: number;
  totalExpenses: number;
  netCollection: number;
  status: 'open' | 'closed';
  entries?: RegisterEntry[];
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