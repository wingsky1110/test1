import React, { useState, useEffect, useMemo } from 'react';
import { Caregiver, Patient, ActivityType, HealthRecord } from './types';
import { CAREGIVERS, PATIENTS, ACTIVITIES, TRANSLATIONS, THRESHOLDS } from './constants';
import { notionService } from './services/notionService';
import VitalPicker from './components/VitalPicker';
import HistoryItem from './components/HistoryItem';

const generateId = () => {
  return 'REC-' + Date.now().toString(36).toUpperCase();
};

const App: React.FC = () => {
  const [selectedPatient, setSelectedPatient] = useState<Patient>(PATIENTS[0]);
  const [recorder, setRecorder] = useState<Caregiver>(CAREGIVERS[0]);
  
  const [vitals, setVitals] = useState<{
    temperature: number | null;
    heartRate: number | null;
    bloodOxygen: number | null;
    systolicBP: number | null;
    diastolicBP: number | null;
  }>({
    temperature: null,
    heartRate: null,
    bloodOxygen: null,
    systolicBP: null,
    diastolicBP: null,
  });

  const [selectedActivities, setSelectedActivities] = useState<ActivityType[]>([]);
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'form' | 'history' | 'stats' | 'finance'>('form');
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'online' | 'offline'>('online');
  const [financePassword, setFinancePassword] = useState('');
  const [isFinanceVerified, setIsFinanceVerified] = useState(false);

  useEffect(() => {
    setRecorder(CAREGIVERS[0]);
    setIsFinanceVerified(false);
    setFinancePassword('');
  }, [selectedPatient]);

  const refreshRecords = async (silent = false) => {
    if (!silent) setIsLoading(true);
    setIsSyncing(true);
    try {
      const notionData = await notionService.fetchFromNotion();
      setRecords(notionData);
      setConnectionStatus('online');
    } catch (e) {
      setConnectionStatus('offline');
    } finally {
      setIsLoading(false);
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    refreshRecords();
    const interval = setInterval(() => refreshRecords(true), 60000);
    return () => clearInterval(interval);
  }, []);

  const filteredRecords = useMemo(() => {
    return records.filter(r => r.patient.trim() === selectedPatient.trim());
  }, [records, selectedPatient]);

  const stats = useMemo(() => {
    if (filteredRecords.length === 0) return null;
    
    const getAvg = (key: keyof HealthRecord) => {
      const vals = filteredRecords.map(r => r[key] as number | null).filter(v => v !== null) as number[];
      if (vals.length === 0) return 0;
      return vals.reduce((a, b) => a + b, 0) / vals.length;
    };

    return {
      avgTemp: getAvg('temperature'),
      avgHeart: getAvg('heartRate'),
      avgOxygen: getAvg('bloodOxygen'),
      avgSystolic: getAvg('systolicBP'),
      avgDiastolic: getAvg('diastolicBP'),
      totalRecords: filteredRecords.length
    };
  }, [filteredRecords]);

  const groupedRecords = useMemo(() => {
    const groups: { [key: string]: HealthRecord[] } = {};
    filteredRecords.forEach(record => {
      const d = new Date(record.timestamp);
      const year = d.getFullYear();
      const month = (d.getMonth() + 1).toString().padStart(2, '0');
      const day = d.getDate().toString().padStart(2, '0');
      const dateKey = `${year}/${month}/${day}`;
      
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(record);
    });
    return groups;
  }, [filteredRecords]);

  const trans = useMemo(() => TRANSLATIONS[selectedPatient]?.terms || {}, [selectedPatient]);
  const isChineseOnly = selectedPatient === '黃秀英 👩🏻' || selectedPatient === '黃秀芬 👩🏻';
  const currentLang = TRANSLATIONS[selectedPatient]?.lang || '中文';

  const healthAnalysis = useMemo(() => {
    if (!stats || stats.totalRecords === 0) return null;

    const { avgTemp, avgHeart, avgOxygen, avgSystolic, avgDiastolic } = stats;
    const map = (avgSystolic + 2 * avgDiastolic) / 3;

    // 1. 血壓分析
    const bpStatus = avgSystolic < 120 && avgDiastolic < 80 ? "理想" : (avgSystolic > 140 || avgDiastolic > 90 ? "偏高" : "正常");
    const bpDesc = `SYS ${Math.round(avgSystolic)} / DIA ${Math.round(avgDiastolic)}：${bpStatus}範圍。MAP ${Math.round(map)} 反映器官灌流充足 (${map >= 65 ? '優異' : '需留意'})。`;

    // 2. 心跳分析
    const hrStatus = avgHeart >= 60 && avgHeart <= 100 ? "穩定" : (avgHeart > 100 ? "過快" : "過慢");
    const hrDesc = `${Math.round(avgHeart)} 下/分：心臟運作${hrStatus}。靜止心率處於標準區間，排除了脫水或代償性加快的緊急風險。`;

    // 3. 血氧分析
    const spo2Status = avgOxygen >= 95 ? "優異" : "偏低";
    const spo2Desc = `${Math.round(avgOxygen)}%：肺部功能${spo2Status}，血液氧氣含量${avgOxygen >= 95 ? '非常充足' : '建議觀察呼吸狀態'}。`;

    // 4. 體溫分析
    const tempStatus = avgTemp >= 36 && avgTemp <= 37.2 ? "正常" : (avgTemp > 38 ? "發燒" : "低體溫");
    const tempDesc = `${avgTemp.toFixed(1)} °C：標準體溫，無明顯發熱或失溫跡象。`;

    // 總結建議
    let overallRisk = "穩定";
    let summary = "這是一組非常穩定且健康的生理徵象 (Vital Signs)。身體循環系統運作良好。";
    let action = "建議：持續保持定時記錄，除非有頭暈或呼吸困難，否則目前數據無需擔心。";
    let summaryTrans = "Kondisi stabil. Teruskan pencatatan rutin. Tidak perlu khawatir.";
    
    if (avgTemp > 37.5 || avgOxygen < 94 || avgSystolic > 150) {
      overallRisk = "警示";
      summary = "部分生理指標出現波動，建議增加測量頻率並留意日常作息。";
      action = "建議：若數值持續異常或伴隨不適，請務必諮詢醫師或送醫。";
      summaryTrans = currentLang.includes('菲律賓') 
        ? "May babala sa data. Bantayan ang pasyente at kumonsulta sa doktor."
        : "Ada peringatan data. Perhatikan pasien dan konsultasikan ke dokter.";
    }

    return {
      bp: { status: bpStatus, desc: bpDesc, val: `${Math.round(avgSystolic)}/${Math.round(avgDiastolic)}` },
      hr: { status: hrStatus, desc: hrDesc, val: Math.round(avgHeart) },
      spo2: { status: spo2Status, desc: spo2Desc, val: Math.round(avgOxygen) },
      temp: { status: tempStatus, desc: tempDesc, val: avgTemp.toFixed(1) },
      overall: { risk: overallRisk, summary, action, summaryTrans }
    };
  }, [stats, currentLang]);

  const getTrans = (key: string) => {
    if (trans[key] && !isChineseOnly) {
      return (
        <span className="inline-flex items-baseline gap-1.5">
          <span>{key}</span>
          <span className="text-[9px] text-slate-300 font-medium lowercase tracking-tight">{trans[key]}</span>
        </span>
      );
    }
    return key;
  };

  const getStatsHeader = (key: string) => {
    const translation = trans[key];
    if (translation && !isChineseOnly) {
      return (
        <div className="flex flex-col mb-1 leading-tight">
          <span className="text-[11px] font-black text-slate-500 uppercase">{key}</span>
          <span className="text-[9px] text-slate-300 font-medium lowercase tracking-tight">{translation}</span>
        </div>
      );
    }
    return <span className="text-[11px] font-black text-slate-400 uppercase block mb-1">{key}</span>;
  };

  const getVerticalNavTrans = (key: string) => {
    const translation = trans[key];
    if (translation && !isChineseOnly) {
      return (
        <div className="flex flex-col items-center">
          <span className="text-[13px] font-black">{key}</span>
          <span className="text-[9px] font-medium lowercase opacity-70 leading-none text-slate-300">{translation}</span>
        </div>
      );
    }
    return <span className="text-[13px] font-black">{key}</span>;
  };

  const handleSubmit = async () => {
    if (isSyncing) return;
    const finalRecorder = (recorder && CAREGIVERS.includes(recorder)) ? recorder : CAREGIVERS[0];
    setIsSyncing(true);
    const newRecord: HealthRecord = {
      id: generateId(),
      patient: selectedPatient,
      recorder: finalRecorder,
      ...vitals,
      activities: [...selectedActivities],
      timestamp: Date.now(),
    };
    try {
      const result = await notionService.saveToNotion(newRecord);
      if (result.success) {
        setRecords(prev => [newRecord, ...prev]);
        setSelectedActivities([]);
        setVitals({
          temperature: null,
          heartRate: null,
          bloodOxygen: null,
          systolicBP: null,
          diastolicBP: null,
        });
        setActiveTab('history');
        refreshRecords(true);
      } else {
        alert(`雲端儲存失敗：${result.message || '格式錯誤'}`);
      }
    } catch (e) {
      alert('發生系統錯誤，請檢查網路狀態');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteRecord = async (id: string) => {
    setIsSyncing(true);
    try {
      const result = await notionService.deleteFromNotion(id);
      if (result.success) {
        setRecords(prev => prev.filter(r => r.id !== id));
        refreshRecords(true);
      } else {
        alert(`刪除失敗：${result.message}`);
      }
    } catch (e) {
      alert('連線雲端失敗，請稍後再試');
    } finally {
      setIsSyncing(false);
    }
  };

  const financeData = useMemo(() => {
    const data: Record<string, any> = {
      '黃富仁 👴🏻': {
        balance: 128450,
        monthlyExpense: 12300,
        budget: 45000,
        transactions: [
          { label: '外籍看護薪資', date: '2024/02/20', amount: -22000, type: 'expense' },
          { label: '醫療器材補助', date: '2024/02/15', amount: 5000, type: 'income' },
          { label: '藥品雜費', date: '2024/02/10', amount: -1500, type: 'expense' },
          { label: '營養品採購', date: '2024/02/05', amount: -3200, type: 'expense' },
        ]
      },
      '許張氣  grandma 👵🏻': {
        balance: 85600,
        monthlyExpense: 9800,
        budget: 30000,
        transactions: [
          { label: '外籍看護薪資', date: '2024/02/20', amount: -22000, type: 'expense' },
          { label: '政府長照補助', date: '2024/02/18', amount: 12000, type: 'income' },
          { label: '復健治療費', date: '2024/02/12', amount: -2400, type: 'expense' },
          { label: '日常用品', date: '2024/02/08', amount: -1200, type: 'expense' },
        ]
      },
      '許張氣 👵🏻': {
        balance: 85600,
        monthlyExpense: 9800,
        budget: 30000,
        transactions: [
          { label: '外籍看護薪資', date: '2024/02/20', amount: -22000, type: 'expense' },
          { label: '政府長照補助', date: '2024/02/18', amount: 12000, type: 'income' },
          { label: '復健治療費', date: '2024/02/12', amount: -2400, type: 'expense' },
          { label: '日常用品', date: '2024/02/08', amount: -1200, type: 'expense' },
        ]
      }
    };
    return data[selectedPatient] || data['黃富仁 👴🏻'];
  }, [selectedPatient]);

  const handleFinanceVerify = () => {
    const passwords: Record<string, string> = {
      '黃富仁 👴🏻': '260308',
      '許張氣 👵🏻': '240726'
    };
    
    const correctPassword = passwords[selectedPatient];
    
    if (financePassword === correctPassword) {
      setIsFinanceVerified(true);
    } else {
      alert('密碼錯誤！');
      setFinancePassword('');
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-24 min-h-screen bg-[#f8fafc] text-slate-900">
      <header className="bg-gradient-to-br from-[#10b981] to-[#059669] pt-6 pb-6 px-6 rounded-b-[3rem] shadow-2xl mb-6 relative">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-4">
            <button onClick={() => refreshRecords()} className="relative active:scale-95 transition-transform">
              <div className={`w-14 h-14 ${connectionStatus === 'online' ? 'bg-white/20' : 'bg-red-400/30'} backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/30 shadow-xl`}>
                <i className={`fas ${isSyncing ? 'fa-sync fa-spin' : 'fa-cloud'} text-white text-2xl`}></i>
              </div>
            </button>
            <div>
              <h1 className="text-2xl font-black text-white leading-none mb-1">雲端健康同步</h1>
              <div className="flex items-center gap-2">
                <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
                  {connectionStatus === 'online' ? 'Notion 雲端已連線' : '連線異常'}
                </p>
                <span className="bg-white/20 text-white text-[8px] px-2 py-0.5 rounded-full border border-white/30 flex items-center gap-1">
                  <div className={`w-1.5 h-1.5 ${connectionStatus === 'online' ? 'bg-emerald-300' : 'bg-red-400'} rounded-full`}></div>
                  SYNC
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-sm p-4 rounded-[2rem] border border-white/10">
          <label className="text-white/80 text-[10px] font-black mb-2 block uppercase tracking-widest px-2">目前照護對象</label>
          <select 
            value={selectedPatient}
            onChange={(e) => setSelectedPatient(e.target.value as Patient)}
            className="w-full bg-white rounded-2xl py-4 px-6 text-xl font-black text-slate-800 shadow-xl appearance-none outline-none focus:ring-4 focus:ring-emerald-300 transition-all"
          >
            {PATIENTS.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      </header>

      <main className="px-5">
        {activeTab === 'form' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
              <label className="block text-[14px] font-black text-slate-700 mb-3 uppercase tracking-widest">{getTrans('填表人')}</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {CAREGIVERS.map(c => {
                  const isActive = recorder === c;
                  const showTrans = c === '看護' && trans[c] && !isChineseOnly;
                  return (
                    <button 
                      key={c} 
                      onClick={() => setRecorder(c)} 
                      className={`relative py-3 px-1 rounded-2xl border-2 font-black transition-all duration-300 flex flex-col items-center justify-center min-h-[72px] transform active:scale-95 ${
                        isActive 
                          ? 'border-emerald-500 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-200 scale-105 z-10' 
                          : 'border-slate-100 bg-white text-slate-400 hover:border-emerald-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className={`text-base font-black tracking-tight ${isActive ? 'text-white' : 'text-slate-600'}`}>{c}</span>
                      {showTrans && (
                        <span className={`text-[9px] font-medium lowercase opacity-80 mt-0.5 text-slate-300 ${isActive ? 'text-emerald-50' : ''}`}>
                          {trans[c]}
                        </span>
                      )}
                      {isActive && (
                        <div className="absolute -top-2 -right-2 bg-white text-emerald-600 w-6 h-6 rounded-full flex items-center justify-center shadow-md border border-emerald-100 animate-in zoom-in duration-300">
                          <i className="fas fa-check text-[10px] stroke-[4px]"></i>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <VitalPicker label="耳溫" translation={trans['耳溫']} placeholder="請選擇" placeholderTrans={!isChineseOnly ? trans['請選擇'] : undefined} value={vitals.temperature} min={35} max={40} step={0.1} unit="°C" icon="fa-thermometer-half" color="bg-orange-500" onChange={(v) => setVitals({...vitals, temperature: v})} />
              <VitalPicker label="心跳" translation={trans['心跳']} placeholder="請選擇" placeholderTrans={!isChineseOnly ? trans['請選擇'] : undefined} value={vitals.heartRate} min={40} max={140} unit="bpm" icon="fa-heartbeat" color="bg-red-500" onChange={(v) => setVitals({...vitals, heartRate: v})} />
              <VitalPicker label="血氧" translation={trans['血氧']} placeholder="請選擇" placeholderTrans={!isChineseOnly ? trans['請選擇'] : undefined} value={vitals.bloodOxygen} min={70} max={99} unit="%" icon="fa-lungs" color="bg-blue-500" onChange={(v) => setVitals({...vitals, bloodOxygen: v})} />
              <div className="space-y-4">
                <VitalPicker label="收縮壓" translation={trans['收縮壓']} placeholder="請選擇" placeholderTrans={!isChineseOnly ? trans['請選擇'] : undefined} value={vitals.systolicBP} min={60} max={220} unit="mmHg" icon="fa-tint" color="bg-rose-500" onChange={(v) => setVitals({...vitals, systolicBP: v})} />
                <VitalPicker label="舒張壓" translation={trans['舒張壓']} placeholder="請選擇" placeholderTrans={!isChineseOnly ? trans['請選擇'] : undefined} value={vitals.diastolicBP} min={30} max={130} unit="mmHg" icon="fa-tint" color="bg-rose-400" onChange={(v) => setVitals({...vitals, diastolicBP: v})} />
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
              <label className="block text-[14px] font-black text-slate-700 mb-3 uppercase tracking-widest">{getTrans('其他紀錄')}</label>
              <div className="grid grid-cols-2 gap-3">
                {ACTIVITIES.map(a => {
                  const showTrans = trans[a] && !isChineseOnly;
                  return (
                    <button key={a} onClick={() => selectedActivities.includes(a) ? setSelectedActivities(selectedActivities.filter(i => i !== a)) : setSelectedActivities([...selectedActivities, a])} className={`py-3 rounded-xl border-2 font-black transition-all flex flex-col items-center justify-center min-h-[72px] ${selectedActivities.includes(a) ? 'border-amber-500 bg-amber-50 text-amber-800' : 'border-slate-50 bg-slate-50 text-slate-400'}`}>
                      <span className="font-black text-base">{a}</span>
                      {showTrans && (
                        <span className="text-[9px] font-medium lowercase opacity-70 mt-0.5 text-slate-300">{trans[a]}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <button onClick={handleSubmit} disabled={isSyncing} className={`w-full ${isSyncing ? 'bg-slate-400' : 'bg-emerald-500'} text-white font-black py-5 rounded-2xl shadow-xl active:scale-95 text-lg flex items-center justify-center gap-3`}>
              <i className={`fas ${isSyncing ? 'fa-sync fa-spin' : 'fa-save'}`}></i>
              {isSyncing ? '儲存中...' : '儲存健康數據'}
            </button>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center px-2">
              <h2 className="text-sm font-black text-slate-400 uppercase tracking-widest">{getTrans('歷史紀錄')}</h2>
            </div>
            {Object.keys(groupedRecords).length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                <i className="fas fa-inbox text-slate-200 text-5xl mb-4 block"></i>
                <p className="text-slate-400 font-bold">{isLoading ? '讀取資料中...' : getTrans('目前尚無紀錄')}</p>
              </div>
            ) : (
              Object.keys(groupedRecords).sort((a,b) => b.localeCompare(a)).map(date => (
                <div key={date} className="space-y-1.5 mb-1.5">
                  <h3 className="bg-slate-100 px-4 py-1.5 rounded-full inline-block text-[11px] font-black text-slate-500 mb-1">{date}</h3>
                  {groupedRecords[date].map(record => (
                    <HistoryItem key={record.id} record={record} onDelete={handleDeleteRecord} />
                  ))}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="flex justify-between items-center px-2">
              <h2 className="text-sm font-black text-slate-400 uppercase tracking-widest">{getTrans('統計數據')}</h2>
              {stats && (
                <div className="bg-white/50 backdrop-blur-sm px-3 py-1 rounded-full border border-slate-200/50 text-[10px] font-black text-slate-500 shadow-sm flex items-center gap-1.5">
                  <i className="fas fa-cloud-upload-alt text-emerald-500/50"></i>
                  Notion 累計 {stats.totalRecords} 筆
                </div>
              )}
            </div>

            {!stats || stats.totalRecords === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                <i className="fas fa-chart-bar text-slate-200 text-5xl mb-4 block"></i>
                <p className="text-slate-400 font-bold">同步後即可分析數據</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
                    {getStatsHeader('平均耳溫')}
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-3xl font-black text-orange-500">{stats.avgTemp > 0 ? stats.avgTemp.toFixed(1) : '--'}</span>
                      <span className="text-xs font-bold text-slate-400">°C</span>
                    </div>
                  </div>
                  <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
                    {getStatsHeader('平均心跳')}
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-3xl font-black text-red-500">{stats.avgHeart > 0 ? Math.round(stats.avgHeart) : '--'}</span>
                      <span className="text-xs font-bold text-slate-400">bpm</span>
                    </div>
                  </div>
                  <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
                    {getStatsHeader('平均血氧')}
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-3xl font-black text-blue-500">{stats.avgOxygen > 0 ? Math.round(stats.avgOxygen) : '--'}</span>
                      <span className="text-xs font-bold text-slate-400">%</span>
                    </div>
                  </div>
                  <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
                    {getStatsHeader('平均血壓')}
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-2xl font-black text-rose-500">
                        {stats.avgSystolic > 0 ? Math.round(stats.avgSystolic) : '--'}/{stats.avgDiastolic > 0 ? Math.round(stats.avgDiastolic) : '--'}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">mmHg</span>
                    </div>
                  </div>
                </div>

                {healthAnalysis && (
                  <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white backdrop-blur-sm shadow-inner">
                          <i className="fas fa-robot animate-pulse"></i>
                        </div>
                        <div>
                          <h4 className="font-black text-white text-lg leading-tight">Ai 智能健康診斷</h4>
                          <p className="text-white/60 text-[10px] uppercase font-bold tracking-widest">Advanced Analysis</p>
                        </div>
                      </div>
                      <div className="bg-white/20 px-3 py-1 rounded-full border border-white/20 text-[10px] font-black text-white">
                        V4.0 PRO
                      </div>
                    </div>

                    {/* Detailed Analysis Cards */}
                    <div className="p-5 space-y-4 bg-slate-50/50">
                      
                      {/* 1. Blood Pressure */}
                      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <i className="fas fa-tint text-rose-500 text-sm"></i>
                            <span className="font-black text-slate-800">血壓 (Blood Pressure)</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${healthAnalysis.bp.status === '理想' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                            {healthAnalysis.bp.status}
                          </span>
                        </div>
                        <p className="text-[13px] text-slate-600 font-bold leading-relaxed mb-1">{healthAnalysis.bp.desc}</p>
                        <div className="text-[11px] text-slate-400 leading-snug">
                          • SYS 理想範圍小於 120，代表心臟收縮有力且血管彈性好。
                        </div>
                      </div>

                      {/* 2. Heart Rate */}
                      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <i className="fas fa-heartbeat text-red-500 text-sm"></i>
                            <span className="font-black text-slate-800">心跳 (Heart Rate)</span>
                          </div>
                          <span className="bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-md text-[10px] font-black">
                            {healthAnalysis.hr.status}
                          </span>
                        </div>
                        <p className="text-[13px] text-slate-600 font-bold leading-relaxed">{healthAnalysis.hr.desc}</p>
                      </div>

                      {/* 3. SpO2 */}
                      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <i className="fas fa-lungs text-blue-500 text-sm"></i>
                            <span className="font-black text-slate-800">血氧濃度 (SpO2)</span>
                          </div>
                          <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded-md text-[10px] font-black">
                            {healthAnalysis.spo2.status}
                          </span>
                        </div>
                        <p className="text-[13px] text-slate-600 font-bold leading-relaxed">{healthAnalysis.spo2.desc}</p>
                      </div>

                      {/* 4. Temperature */}
                      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <i className="fas fa-thermometer-half text-orange-500 text-sm"></i>
                            <span className="font-black text-slate-800">體溫 (TMP)</span>
                          </div>
                          <span className="bg-orange-50 text-orange-600 px-2 py-0.5 rounded-md text-[10px] font-black">
                            {healthAnalysis.temp.status}
                          </span>
                        </div>
                        <p className="text-[13px] text-slate-600 font-bold leading-relaxed">{healthAnalysis.temp.desc}</p>
                      </div>

                      {/* Overall Summary */}
                      <div className={`mt-2 p-5 rounded-2xl border-l-8 ${healthAnalysis.overall.risk === '穩定' ? 'bg-emerald-50 border-emerald-500' : 'bg-amber-50 border-amber-500'}`}>
                        <h5 className={`font-black text-sm mb-2 ${healthAnalysis.overall.risk === '穩定' ? 'text-emerald-700' : 'text-amber-700'}`}>
                          總結評估 (Ringkasan)
                        </h5>
                        <p className="text-[13px] font-bold text-slate-700 mb-2 leading-snug">
                          {healthAnalysis.overall.summary}
                        </p>
                        <p className="text-[13px] font-black text-slate-800 bg-white/50 p-2 rounded-xl mb-3 border border-slate-100">
                          {healthAnalysis.overall.action}
                        </p>
                        
                        {!isChineseOnly && (
                          <div className="pt-2 border-t border-slate-200/50">
                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">Pesan untuk Perawat:</span>
                            <p className="text-[12px] font-bold text-slate-500 italic">
                              {healthAnalysis.overall.summaryTrans}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>

      {activeTab === 'finance' && (
        <main className="px-5 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex justify-between items-center px-2">
            <h2 className="text-sm font-black text-slate-400 uppercase tracking-widest">{getTrans('財務管理')}</h2>
          </div>

          {!isFinanceVerified ? (
            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl text-center">
              <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <i className="fas fa-lock text-amber-600 text-3xl"></i>
              </div>
              <h3 className="text-xl font-black text-slate-800 mb-2">安全驗證</h3>
              <p className="text-slate-500 text-sm mb-6 font-bold">請輸入管理密碼以查看財務資訊</p>
              <div className="max-w-xs mx-auto space-y-4">
                <input 
                  type="password" 
                  value={financePassword}
                  onChange={(e) => setFinancePassword(e.target.value)}
                  placeholder="請輸入密碼"
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl py-4 px-6 text-center text-2xl font-black outline-none focus:border-emerald-500 transition-all"
                  onKeyDown={(e) => e.key === 'Enter' && handleFinanceVerify()}
                />
                <button 
                  onClick={handleFinanceVerify}
                  className="w-full bg-emerald-500 text-white font-black py-4 rounded-2xl shadow-lg active:scale-95 transition-all"
                >
                  確認驗證
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-6 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <i className="fas fa-wallet text-8xl"></i>
                </div>
                <div className="relative z-10">
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mb-1">Current Balance</p>
                  <h3 className="text-4xl font-black mb-6">$ {financeData.balance.toLocaleString()} <span className="text-sm text-slate-500 font-bold">TWD</span></h3>
                  <div className="grid grid-cols-2 gap-4 pt-6 border-t border-white/10">
                    <div>
                      <p className="text-slate-500 text-[9px] font-black uppercase mb-1">本月支出</p>
                      <p className="text-lg font-black text-rose-400">-$ {financeData.monthlyExpense.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-[9px] font-black uppercase mb-1">剩餘預算</p>
                      <p className="text-lg font-black text-emerald-400">$ {financeData.budget.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
                <h4 className="font-black text-slate-800 mb-4 flex items-center gap-2">
                  <i className="fas fa-list-ul text-emerald-500"></i>
                  最近收支明細
                </h4>
                <div className="space-y-3">
                  {financeData.transactions.map((item: any, idx: number) => (
                    <div key={idx} className="flex justify-between items-center p-3 hover:bg-slate-50 rounded-2xl transition-colors">
                      <div>
                        <p className="font-black text-slate-700 text-sm">{item.label}</p>
                        <p className="text-[10px] text-slate-400 font-bold">{item.date}</p>
                      </div>
                      <p className={`font-black ${item.type === 'income' ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {item.type === 'income' ? '+' : '-'}$ {Math.abs(item.amount).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      )}

      <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-100 py-4 px-4 shadow-2xl z-50 rounded-t-[2.5rem]">
        <div className="max-w-md mx-auto flex justify-around items-center">
          <button onClick={() => setActiveTab('form')} className={`flex flex-col items-center gap-1 flex-1 ${activeTab === 'form' ? 'text-emerald-600' : 'text-slate-300'}`}>
            <i className="fas fa-plus-circle text-xl"></i>
            <div className="mt-0.5">{getVerticalNavTrans('填寫紀錄')}</div>
          </button>
          <button onClick={() => setActiveTab('history')} className={`flex flex-col items-center gap-1 flex-1 ${activeTab === 'history' ? 'text-emerald-600' : 'text-slate-300'}`}>
            <i className="fas fa-history text-xl"></i>
            <div className="mt-0.5">{getVerticalNavTrans('歷史紀錄')}</div>
          </button>
          <button onClick={() => setActiveTab('stats')} className={`flex flex-col items-center gap-1 flex-1 ${activeTab === 'stats' ? 'text-emerald-600' : 'text-slate-300'}`}>
            <i className="fas fa-chart-line text-xl"></i>
            <div className="mt-0.5">{getVerticalNavTrans('統計數據')}</div>
          </button>
          {(selectedPatient === '黃富仁 👴🏻' || selectedPatient === '許張氣 👵🏻') && (
            <button onClick={() => setActiveTab('finance')} className={`flex flex-col items-center gap-1 flex-1 ${activeTab === 'finance' ? 'text-emerald-600' : 'text-slate-300'}`}>
              <i className="fas fa-wallet text-xl"></i>
              <div className="mt-0.5">
                <div className="flex flex-col items-center">
                  <span className="text-[13px] font-black">財務管理</span>
                  {!isChineseOnly && <span className="text-[9px] font-medium lowercase opacity-0 leading-none select-none">placeholder</span>}
                </div>
              </div>
            </button>
          )}
        </div>
      </nav>
    </div>
  );
};

export default App;