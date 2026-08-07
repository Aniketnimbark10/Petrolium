// src/services/registerService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  PumpSalesItem,
  PaymentCollectionBreakdown,
  ExpensesBreakdown,
  CashCalculation,
  CreditDetailEntry,
} from '../types/navigation';

export const REGISTER_DRAFT_KEY = 'petrolium_register_draft_v1';

export const calculateDayFromDate = (dateStr: string): string => {
  if (!dateStr) return '';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const dateObj = new Date(year, month, day);
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      return days[dateObj.getDay()] || '';
    }
  } catch (err) {
    console.error('Error calculating day:', err);
  }
  return '';
};

export const computePumpSalesItem = (
  opening: number,
  closing: number,
  testing: number,
  rate: number,
  pumpNumber: string
): PumpSalesItem => {
  const meterSales = Math.max(0, closing - opening);
  const netSales = Math.max(0, meterSales - testing);
  const amount = parseFloat((netSales * rate).toFixed(2));
  return {
    pumpNumber,
    openingReading: opening,
    closingReading: closing,
    meterSales,
    testing,
    netSales,
    rate,
    amount,
  };
};

export const computeGrandTotalSales = (pumps: PumpSalesItem[]): number => {
  return parseFloat(pumps.reduce((sum, p) => sum + (p.amount || 0), 0).toFixed(2));
};

export const computeTotalCollection = (pc: Partial<PaymentCollectionBreakdown>): number => {
  const cash = pc.cash || 0;
  const upi = pc.upi || 0;
  const atmCard = pc.atmCard || 0;
  const hpPay = pc.hpPay || 0;
  const dtPlus = pc.dtPlus || 0;
  const credit = pc.credit || 0;
  return parseFloat((cash + upi + atmCard + hpPay + dtPlus + credit).toFixed(2));
};

export const computeTotalExpense = (eb: Partial<ExpensesBreakdown>): number => {
  const returnAmt = eb.returnAmt || 0;
  const staffExpense = eb.staffExpense || 0;
  const officeExpense = eb.officeExpense || 0;
  const miscExpense = eb.miscExpense || 0;
  return parseFloat((returnAmt + staffExpense + officeExpense + miscExpense).toFixed(2));
};

export const computeNetCashInHand = (
  totalSales: number,
  upi: number,
  atmCard: number,
  credit: number,
  expenses: number,
  oilSales: number
): number => {
  const net = totalSales - upi - atmCard - credit - expenses + oilSales;
  return parseFloat(net.toFixed(2));
};

export const validateRegisterForm = (data: {
  pumps: PumpSalesItem[];
  creditEntries: CreditDetailEntry[];
}): { valid: boolean; error?: string } => {
  for (const pump of data.pumps) {
    if (pump.closingReading < pump.openingReading && (pump.openingReading > 0 || pump.closingReading > 0)) {
      return {
        valid: false,
        error: `Pump ${pump.pumpNumber}: Closing reading (${pump.closingReading}) cannot be less than opening reading (${pump.openingReading})`,
      };
    }
    if (pump.testing > pump.meterSales) {
      return {
        valid: false,
        error: `Pump ${pump.pumpNumber}: Testing volume (${pump.testing}) cannot exceed meter sales (${pump.meterSales})`,
      };
    }
    if (pump.rate < 0) {
      return {
        valid: false,
        error: `Pump ${pump.pumpNumber}: Fuel rate cannot be negative`,
      };
    }
  }

  for (const credit of data.creditEntries) {
    if (!credit.partyName.trim()) {
      return { valid: false, error: 'Credit party name cannot be empty' };
    }
    if (credit.amount < 0) {
      return { valid: false, error: `Credit amount for "${credit.partyName}" cannot be negative` };
    }
  }

  return { valid: true };
};

export const saveRegisterDraft = async (draftData: any) => {
  try {
    await AsyncStorage.setItem(REGISTER_DRAFT_KEY, JSON.stringify(draftData));
  } catch (err) {
    console.error('Error saving draft:', err);
  }
};

export const loadRegisterDraft = async (): Promise<any | null> => {
  try {
    const json = await AsyncStorage.getItem(REGISTER_DRAFT_KEY);
    return json ? JSON.parse(json) : null;
  } catch (err) {
    console.error('Error loading draft:', err);
    return null;
  }
};

export const clearRegisterDraft = async () => {
  try {
    await AsyncStorage.removeItem(REGISTER_DRAFT_KEY);
  } catch (err) {
    console.error('Error clearing draft:', err);
  }
};
