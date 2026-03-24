
import { HealthRecord } from '../types';

/**
 * 輔助存儲服務 (v40 - 雲端化移除本地依賴)
 */

export const storageService = {
  saveUrl: (url: string) => {
    // 現在不建議手動設置 URL，交由環境變數控制
    return true;
  },

  // 僅供兼容，實際邏輯移往 notionService
  getRecords: async (): Promise<HealthRecord[]> => {
    return [];
  },

  saveRecord: async (record: HealthRecord): Promise<void> => {
    // 已經轉向 Notion
  },

  deleteRecord: async (id: string): Promise<void> => {
    // 已經轉向 Notion
  }
};