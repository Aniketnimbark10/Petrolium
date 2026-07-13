// src/types/index.ts
export interface LoginCredentials {
    mobileNumber: string;
    password: string;
    rememberMe: boolean;
  }
  
  export interface PaymentSummary {
    cash: number;
    upi: number;
    credit: number;
    atmCard: number;
    hpPay: number;
    dtPlus: number;
  }
  
  export interface DailyStats {
    totalSales: number;
    vsYesterday: number;
    payments: PaymentSummary;
    totalCollection: number;
  }
  
  export interface DailyRegister {
    date: string;
    entries: number[];
  }