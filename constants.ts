import { Caregiver, Patient, ActivityType } from './types';

export const CAREGIVERS: Caregiver[] = ['看護', '黃秀英', '黃秀芬', '其他人'];
// Fixed invalid syntax: used commas instead of | (bitwise OR) in array literal
export const PATIENTS: Patient[] = ['黃富仁 👴🏻', '許張氣 👵🏻', '黃秀英 👩🏻', '黃秀芬 👩🏻'];
export const ACTIVITIES: ActivityType[] = ['奶粉🍼', '藥💊', '腹瀉💩', '氧氣💭'];

export const THRESHOLDS = {
  TEMP: { min: 35.0, max: 40.0, step: 0.1 },
  HEART_RATE: { min: 40, max: 140 },
  SPO2: { min: 93, max: 99 },
  SYSTOLIC: { min: 90, max: 140 },
  DIASTOLIC: { min: 60, max: 90 },
};

export const INITIAL_VALUES = {
  temperature: 36.5,
  heartRate: 75,
  bloodOxygen: 98,
  systolicBP: 120,
  diastolicBP: 80,
};

export const TRANSLATIONS: Record<string, any> = {
  '黃富仁 👴🏻': {
    lang: '印尼語 (Indonesian)',
    terms: {
      '填表人': 'Pencatat',
      '看護': 'Perawat',
      '其他人': 'Orang Lain',
      '耳溫': 'Suhu Telinga',
      '心跳': 'Detak Jantung',
      '血氧': 'Oksigen Darah',
      '收縮壓': 'Tekanan Sistolik',
      '舒張壓': 'Tekanan Diastolik',
      '平均耳溫': 'Rata-rata Suhu Telinga',
      '平均心跳': 'Rata-rata Detak Jantung',
      '平均血氧': 'Rata-rata Oksigen',
      '平均血壓': 'Rata-rata Tekanan Darah',
      '其他紀錄': 'Catatan Lainnya',
      '奶粉🍼': 'Susu Formula',
      '藥💊': 'Obat',
      '腹瀉💩': 'Diare',
      '氧氣💭': 'Oksigen',
      '儲存健康數據': 'Simpan Data Kesehatan',
      '填寫紀錄': 'Isi Data',
      '歷史紀錄': 'Riwayat',
      '統計數據': 'Statistik',
      '財務管理': 'Manajemen Keuangan',
      '異常警告：需要密切觀察或送醫諮詢！': 'Peringatan! Perlu observasi atau bantuan medis!',
      '目前尚無紀錄': 'Belum ada data',
      '記錄人': 'Dicatat oleh',
      '體溫': 'Suhu',
      '血壓': 'Tekanan Darah',
      '無測量': 'Tidak diukur',
      '請選擇': 'Silakan pilih'
    }
  },
  '許張氣 👵🏻': {
    lang: '菲律賓語 (Filipino)',
    terms: {
      '填表人': 'Tagapagtala',
      '看護': 'Tagapag-alaga',
      '其他人': 'Iba pa',
      '耳溫': 'Temperatura sa Tainga',
      '心跳': 'Tibok ng Puso',
      '血氧': 'Oxygen sa Dugo',
      '收縮壓': 'Systolic Pressure',
      '舒張壓': 'Diastolic Pressure',
      '平均耳溫': 'Average na Temperatura sa Tainga',
      '平均心跳': 'Average na Tibok ng Puso',
      '平均血氧': 'Average na Oxygen',
      '平均血壓': 'Average na Presyon',
      '其他紀錄': 'Iba pang mga Tala',
      '奶粉🍼': 'Gatas',
      '藥💊': 'Gamot',
      '腹瀉💩': 'Pagtatatae',
      '氧氣💭': 'Oksihina',
      '儲存健康數據': 'I-save ang Data',
      '填寫紀錄': 'Magtala',
      '歷史紀錄': 'Kasaysayan',
      '統計數據': 'Estadistika',
      '財務管理': 'Pamamahala ng Pananalapi',
      '異常警告：需要密切觀察或送醫諮詢！': 'Babala! Kailangan ng medikal na tulong!',
      '目前尚無紀錄': 'Wala pang nakatala',
      '記錄人': 'Itinala ni',
      '體溫': 'Init ng katawan',
      '血壓': 'Presyon',
      '無測量': 'Hindi sinukat',
      '請選擇': 'Pumili'
    }
  },
  '黃秀英 👩🏻': {
    lang: '印尼語 (Indonesian)',
    terms: {
      '填表人': 'Pencatat',
      '看護': 'Perawat',
      '其他人': 'Orang Lain',
      '耳溫': 'Suhu Telinga',
      '心跳': 'Detak Jantung',
      '血氧': 'Oksigen Darah',
      '收縮壓': 'Tekanan Sistolik',
      '舒張壓': 'Tekanan Diastolik',
      '平均耳溫': 'Rata-rata Suhu Telinga',
      '平均心跳': 'Rata-rata Detak Jantung',
      '平均血氧': 'Rata-rata Oksigen',
      '平均血壓': 'Rata-rata Tekanan Darah',
      '其他紀錄': 'Catatan Lainnya',
      '奶粉🍼': 'Susu Formula',
      '藥💊': 'Obat',
      '腹瀉💩': 'Diare',
      '氧氣💭': 'Oksigen',
      '儲存健康數據': 'Simpan Data Kesehatan',
      '填寫紀錄': 'Isi Data',
      '歷史紀錄': 'Riwayat',
      '統計數據': 'Statistik',
      '異常警告：需要密切觀察或送醫諮詢！': 'Peringatan! Perlu observasi atau bantuan medis!',
      '目前尚無紀錄': 'Belum ada data',
      '記錄人': 'Dicatat oleh',
      '體溫': 'Suhu',
      '血壓': 'Tekanan Darah',
      '無測量': 'Tidak diukur',
      '請選擇': 'Silakan pilih'
    }
  },
  '黃秀芬 👩🏻': {
    lang: '印尼語 (Indonesian)',
    terms: {
      '填表人': 'Pencatat',
      '看護': 'Perawat',
      '其他人': 'Orang Lain',
      '耳溫': 'Suhu Telinga',
      '心跳': 'Detak Jantung',
      '血氧': 'Oksigen Darah',
      '收縮壓': 'Tekanan Sistolik',
      '舒張壓': 'Tekanan Diastolik',
      '平均耳溫': 'Rata-rata Suhu Telinga',
      '平均心跳': 'Rata-rata Detak Jantung',
      '平均血氧': 'Rata-rata Oksigen',
      '平均血壓': 'Rata-rata Tekanan Darah',
      '其他紀錄': 'Catatan Lainnya',
      '奶粉🍼': 'Susu Formula',
      '藥💊': 'Obat',
      '腹瀉💩': 'Diare',
      '氧氣💭': 'Oksigen',
      '儲存健康數據': 'Simpan Data Kesehatan',
      '填寫紀錄': 'Isi Data',
      '歷史紀錄': 'Riwayat',
      '統計數據': 'Statistik',
      '異常警告：需要密切觀察或送醫諮詢！': 'Peringatan! Perlu observasi atau bantuan medis!',
      '目前尚無紀錄': 'Belum ada data',
      '記錄人': 'Dicatat oleh',
      '體溫': 'Suhu',
      '血壓': 'Tekanan Darah',
      '無測量': 'Tidak diukur',
      '請選擇': 'Silakan pilih'
    }
  }
};