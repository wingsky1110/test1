export type Caregiver = '看護' | '黃秀英' | '黃秀芬' | '其他人';
export type Patient = '黃富仁 👴🏻' | '許張氣 👵🏻' | '黃秀英 👩🏻' | '黃秀芬 👩🏻';
export type ActivityType = '奶粉🍼' | '藥💊' | '腹瀉💩' | '氧氣💭';

export type TabType = 'form' | 'history' | 'stats' | 'finance';

export interface HealthRecord {
  id: string;
  patient: Patient;
  recorder: Caregiver;
  temperature: number | null;
  heartRate: number | null;
  bloodOxygen: number | null;
  systolicBP: number | null;
  diastolicBP: number | null;
  activities: ActivityType[];
  timestamp: number;
}

export interface FinancialRecord {
  id: string;
  patient: Patient;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  note: string;
  date: string;
  timestamp: number;
}

export interface VitalStatus {
  isNormal: boolean;
  warnings: string[];
}