
import { HealthRecord, Patient, Caregiver, ActivityType } from '../types';

const normalizePatientName = (rawName: string): Patient => {
  if (!rawName) return '黃富仁 👴🏻';
  if (rawName.startsWith('黃富仁')) return '黃富仁 👴🏻';
  // Fix: Corrected invalid Patient string and unified normalization for '許張氣'
  if (rawName.includes('許張氣')) return '許張氣 👵🏻';
  if (rawName.startsWith('黃秀英')) return '黃秀英 👩🏻';
  if (rawName.startsWith('黃秀芬')) return '黃秀芬 👩🏻';
  return rawName as Patient;
};

export const notionService = {
  saveToNotion: async (record: HealthRecord): Promise<{ success: boolean; message?: string }> => {
    try {
      const formattedActivities = (Array.isArray(record.activities) ? record.activities : [record.activities])
        .flatMap(a => typeof a === 'string' ? a.split(',') : [a])
        .map(a => String(a).trim())
        .filter(a => a !== '')
        .map(a => ({ name: a }));

      // 處理血壓字串，若有一方為 null 則顯示 ---
      const bpDisplay = (record.systolicBP === null || record.diastolicBP === null) 
        ? '--- / ---' 
        : `${record.systolicBP} / ${record.diastolicBP}`;

      const response = await fetch('/api/notion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          properties: {
            '名稱': { title: [{ text: { content: record.patient } }] },
            '時間': { date: { start: new Date(record.timestamp).toISOString() } },
            '耳溫': { number: record.temperature },
            '心跳': { number: record.heartRate },
            '血氧': { number: record.bloodOxygen },
            '血壓': { rich_text: [{ text: { content: bpDisplay } }] },
            '填表人': { select: { name: record.recorder } },
            '餵食紀錄': { multi_select: formattedActivities },
            '內部ID': { rich_text: [{ text: { content: record.id } }] }
          }
        })
      });

      if (!response.ok) {
        const result = await response.json();
        return { success: false, message: result.error || '儲存失敗' };
      }
      return { success: true };
    } catch (error: any) {
      return { success: false, message: `網路異常: ${error.message}` };
    }
  },

  deleteFromNotion: async (pageId: string): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await fetch('/api/notion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', pageId })
      });

      if (!response.ok) {
        const result = await response.json();
        return { success: false, message: result.error || '刪除失敗' };
      }
      return { success: true };
    } catch (error: any) {
      return { success: false, message: `刪除時發生連線錯誤: ${error.message}` };
    }
  },

  fetchFromNotion: async (): Promise<HealthRecord[]> => {
    try {
      const response = await fetch('/api/notion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'query' })
      });

      if (!response.ok) throw new Error('無法讀取雲端數據');

      const data = await response.json();
      
      return data.results.map((page: any) => {
        const props = page.properties;
        const bpText = props['血壓']?.rich_text[0]?.text.content || '--- / ---';
        const bpMatch = bpText.split('/').map((s: string) => s.trim());
        const rawName = props['名稱']?.title[0]?.text.content || '';
        
        const parseNum = (val: any) => (val === null || val === undefined) ? null : Number(val);

        return {
          id: page.id, 
          patient: normalizePatientName(rawName),
          recorder: props['填表人']?.select?.name as Caregiver || '未知',
          temperature: parseNum(props['耳溫']?.number),
          heartRate: parseNum(props['心跳']?.number),
          bloodOxygen: parseNum(props['血氧']?.number),
          systolicBP: bpMatch[0] === '---' ? null : (parseInt(bpMatch[0]) || null),
          diastolicBP: bpMatch[1] === '---' ? null : (parseInt(bpMatch[1]) || null),
          activities: props['餵食紀錄']?.multi_select.map((s: any) => s.name as ActivityType) || [],
          timestamp: props['時間']?.date?.start ? new Date(props['時間'].date.start).getTime() : Date.now(),
        };
      });
    } catch (error) {
      console.error('Fetch Error:', error);
      return [];
    }
  }
};
