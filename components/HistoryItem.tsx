import React, { useState, useRef, useEffect } from 'react';
import { HealthRecord, VitalStatus, Caregiver } from '../types';
import { THRESHOLDS, TRANSLATIONS } from '../constants';

interface HistoryItemProps {
  record: HealthRecord & { isSynced?: boolean };
  onDelete: (id: string) => void;
}

const HistoryItem: React.FC<HistoryItemProps> = ({ record, onDelete }) => {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [password, setPassword] = useState('');
  
  // 滑動互動相關狀態
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const [isOpened, setIsOpened] = useState(false);
  const startX = useRef(0);
  const currentX = useRef(0);
  const DELETE_BUTTON_WIDTH = 85;

  const trans = TRANSLATIONS[record.patient]?.terms || {};
  const isChineseOnly = record.patient === '黃秀英 👩🏻' || record.patient === '黃秀芬 👩🏻';
  
  // 歷史紀錄中的無測量統一使用 "—" 顯示
  const unmeasured = '—';

  const getRecorderStyle = (recorder: Caregiver) => {
    switch (recorder) {
      case '看護': return 'bg-[#e7f9f4] text-[#10b981]';
      case '黃秀英': return 'bg-[#e0f2fe] text-[#0ea5e9]';
      case '黃秀芬': return 'bg-[#eef2ff] text-[#6366f1]';
      default: return 'bg-[#f1f5f9] text-[#64748b]';
    }
  };

  const checkVitals = (r: HealthRecord): VitalStatus => {
    const warnings: string[] = [];
    if (r.temperature !== null) {
      if (r.temperature > THRESHOLDS.TEMP.max) warnings.push('體溫過高');
      if (r.temperature < THRESHOLDS.TEMP.min) warnings.push('體溫過低');
    }
    if (r.heartRate !== null) {
      if (r.heartRate > THRESHOLDS.HEART_RATE.max) warnings.push('心跳過快');
      if (r.heartRate < THRESHOLDS.HEART_RATE.min) warnings.push('心跳過慢');
    }
    if (r.bloodOxygen !== null) {
      if (r.bloodOxygen < THRESHOLDS.SPO2.min) warnings.push('血氧偏低');
    }
    if (r.systolicBP !== null) {
      if (r.systolicBP > THRESHOLDS.SYSTOLIC.max) warnings.push('收縮壓過高');
      if (r.systolicBP < THRESHOLDS.SYSTOLIC.min) warnings.push('收縮壓過低');
    }
    if (r.diastolicBP !== null) {
      if (r.diastolicBP > THRESHOLDS.DIASTOLIC.max) warnings.push('舒張壓過高');
      if (r.diastolicBP < THRESHOLDS.DIASTOLIC.min) warnings.push('舒張壓過低');
    }
    return { isNormal: warnings.length === 0, warnings };
  };

  const status = checkVitals(record);
  const isTempAbnormal = record.temperature !== null && (record.temperature > THRESHOLDS.TEMP.max || record.temperature < THRESHOLDS.TEMP.min);
  const isHeartAbnormal = record.heartRate !== null && (record.heartRate > THRESHOLDS.HEART_RATE.max || record.heartRate < THRESHOLDS.HEART_RATE.min);
  const isSpo2Abnormal = record.bloodOxygen !== null && (record.bloodOxygen < THRESHOLDS.SPO2.min);
  const isBPAbnormal = status.warnings.some(w => w.includes('壓'));

  const dateObj = new Date(record.timestamp);
  const hour = dateObj.getHours();
  const period = hour >= 12 ? '下午' : '上午';
  const displayHour = hour % 12 || 12;
  const hourStr = displayHour.toString().padStart(2, '0');
  const minuteStr = dateObj.getMinutes().toString().padStart(2, '0');
  const finalTimeDisplay = `${period}${hourStr}:${minuteStr}`;
  
  const warningSlogan = '數值異常，請留意狀況或送醫！';
  const translatedSlogan = (trans[warningSlogan] && !isChineseOnly) ? trans[warningSlogan] : 'Nilai tidak normal, harap perhatikan atau ke dokter!';

  const handleConfirmDelete = () => {
    if (password === '1110') {
      onDelete(record.id);
      setShowDeleteModal(false);
      setPassword('');
      setIsOpened(false);
      setSwipeOffset(0);
    } else {
      alert('密碼錯誤！');
      setPassword('');
    }
  };

  const handleStart = (clientX: number) => {
    startX.current = clientX;
    setIsSwiping(true);
  };

  const handleMove = (clientX: number) => {
    if (!isSwiping) return;
    currentX.current = clientX;
    const diff = currentX.current - startX.current;
    
    let newOffset = isOpened ? diff - DELETE_BUTTON_WIDTH : diff;
    if (newOffset > 0) newOffset = newOffset * 0.15;
    if (newOffset < -140) newOffset = -140 + (newOffset + 140) * 0.2;
    setSwipeOffset(newOffset);
  };

  const handleEnd = () => {
    if (!isSwiping) return;
    setIsSwiping(false);
    if (swipeOffset < -45) {
      setSwipeOffset(-DELETE_BUTTON_WIDTH);
      setIsOpened(true);
    } else {
      setSwipeOffset(0);
      setIsOpened(false);
    }
  };

  const resetSwipe = () => {
    setSwipeOffset(0);
    setIsOpened(false);
  };

  const showRedBg = swipeOffset < -1 || isOpened;

  return (
    <>
      <div className="relative mx-1 mb-1.5 overflow-hidden rounded-[1.8rem] select-none touch-pan-y shadow-sm">
        
        {/* 底層：全滿的紅色背景刪除區塊 */}
        <div 
          onClick={() => setShowDeleteModal(true)}
          className={`absolute inset-0 bg-[#ff4d60] transition-opacity duration-200 flex items-center justify-end ${showRedBg ? 'opacity-100' : 'opacity-0'}`}
        >
          <div className="w-[85px] flex flex-col items-center justify-center text-white px-2">
            <i className="fas fa-trash-can text-xl mb-1.5"></i>
            <span className="text-[12px] font-black tracking-widest">刪除</span>
          </div>
        </div>

        {/* 上層：主內容卡片 */}
        <div 
          className={`bg-white rounded-[1.8rem] border shadow-sm relative z-10 cursor-grab active:cursor-grabbing will-change-transform ${
            !status.isNormal ? 'border-red-100 ring-1 ring-red-50' : 'border-slate-50'
          } ${!isSwiping ? 'transition-transform duration-500 cubic-bezier(0.16, 1, 0.3, 1)' : ''}`}
          style={{ 
            transform: `translate3d(${swipeOffset}px, 0, 0)`,
          }}
          
          onTouchStart={(e) => handleStart(e.touches[0].clientX)}
          onTouchMove={(e) => handleMove(e.touches[0].clientX)}
          onTouchEnd={handleEnd}
          
          onMouseDown={(e) => handleStart(e.clientX)}
          onMouseMove={(e) => handleMove(e.clientX)}
          onMouseUp={handleEnd}
          onMouseLeave={() => isSwiping && handleEnd()}
          
          onClick={() => isOpened && resetSwipe()}
        >
          
          {!status.isNormal && (
            <div className="m-3 p-3 rounded-[1.5rem] flex items-start gap-4 animate-flash-bg border border-red-100/50 shadow-sm">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm flex-shrink-0">
                 <i className="fas fa-exclamation-triangle text-red-400 text-sm"></i>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-red-400 text-base font-black leading-tight tracking-tight">{warningSlogan}</span>
                <span className="text-red-300 text-[11px] font-bold leading-tight">{translatedSlogan}</span>
              </div>
            </div>
          )}

          <div className="pl-6 pr-6 pt-2 pb-0 flex items-center">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div className={`${getRecorderStyle(record.recorder)} px-2 py-0.5 rounded-lg shrink-0 shadow-sm border border-black/5`}>
                 <span className="text-[11px] font-black">{record.recorder}</span>
              </div>
              <span className="text-slate-500 text-sm font-bold tracking-tight shrink-0">
                {finalTimeDisplay}
              </span>
              
              <div className="flex gap-1 overflow-x-auto no-scrollbar py-0.5 ml-1">
                {record.activities.map((a, i) => (
                  <span key={i} className="bg-amber-50 text-amber-700 text-[9px] font-black px-1.5 py-0.5 rounded-md border border-amber-100/50 whitespace-nowrap shadow-sm">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="h-[1px] bg-slate-50 mx-6 mb-1"></div>

          <div className="grid grid-cols-4 px-6 gap-2 pb-2">
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-1.5 mb-1">
                <i className="fas fa-thermometer-half text-orange-400 text-[10px]"></i>
                <span className="text-slate-400 text-[10px] font-bold">耳溫</span>
              </div>
              {record.temperature !== null ? (
                <span className={`text-2xl font-bold tracking-tighter transition-all ${isTempAbnormal ? 'animate-pulse-red' : 'text-slate-700'}`}>
                  {record.temperature.toFixed(1)}<span className="text-[10px] ml-0.5 opacity-40 font-medium">°C</span>
                </span>
              ) : (
                <span className="text-xl font-black text-slate-300">{unmeasured}</span>
              )}
            </div>

            <div className="flex flex-col items-center">
              <div className="flex items-center gap-1.5 mb-1">
                <i className="fas fa-heartbeat text-red-400 text-[10px]"></i>
                <span className="text-slate-400 text-[10px] font-bold">心跳</span>
              </div>
              {record.heartRate !== null ? (
                <span className={`text-2xl font-bold tracking-tighter transition-all ${isHeartAbnormal ? 'animate-pulse-red' : 'text-slate-700'}`}>
                  {record.heartRate}
                </span>
              ) : (
                <span className="text-xl font-black text-slate-300">{unmeasured}</span>
              )}
            </div>

            <div className="flex flex-col items-center">
              <div className="flex items-center gap-1.5 mb-1">
                <i className="fas fa-lungs text-blue-400 text-[10px]"></i>
                <span className="text-slate-400 text-[10px] font-bold">血氧</span>
              </div>
              {record.bloodOxygen !== null ? (
                <span className={`text-2xl font-bold tracking-tighter transition-all ${isSpo2Abnormal ? 'animate-pulse-red' : 'text-slate-700'}`}>
                  {record.bloodOxygen}<span className="text-[10px] ml-0.5 opacity-40 font-medium">%</span>
                </span>
              ) : (
                <span className="text-xl font-black text-slate-300">{unmeasured}</span>
              )}
            </div>

            <div className="flex flex-col items-center">
              <div className="flex items-center gap-1.5 mb-1">
                <i className="fas fa-tint text-rose-400 text-[10px]"></i>
                <span className="text-slate-400 text-[10px] font-bold">血壓</span>
              </div>
              {record.systolicBP !== null && record.diastolicBP !== null ? (
                <span className={`text-2xl font-bold tracking-tighter transition-all ${isBPAbnormal ? 'animate-pulse-red' : 'text-slate-700'}`}>
                  {record.systolicBP}<span className="mx-0.5 text-slate-200">/</span>{record.diastolicBP}
                </span>
              ) : (
                <span className="text-xl font-black text-slate-300">{unmeasured}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {showDeleteModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => { setShowDeleteModal(false); resetSwipe(); }}></div>
          <div className="relative w-full max-sm max-w-sm bg-white rounded-[2rem] shadow-2xl p-8 animate-in zoom-in duration-200">
            <button onClick={() => { setShowDeleteModal(false); resetSwipe(); }} className="absolute right-6 top-6 text-slate-300 hover:text-slate-500 transition-colors">
              <i className="fas fa-times text-2xl"></i>
            </button>
            <h3 className="text-[20px] font-black text-slate-800 mb-4 flex items-center gap-2">
                <i className="fas fa-shield-alt text-emerald-500 text-lg"></i>
                確認刪除 (Hapus)
            </h3>
            <p className="text-slate-500 font-bold mb-6">這項操作無法撤銷。請輸入密碼：</p>
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••"
              className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl py-4 px-6 text-center text-2xl font-black mb-6 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all tracking-[0.5em]"
            />
            <div className="flex gap-4">
              <button onClick={() => { setShowDeleteModal(false); resetSwipe(); }} className="flex-1 bg-slate-100 text-slate-500 font-black py-4 rounded-2xl active:bg-slate-200 transition-colors">取消</button>
              <button onClick={handleConfirmDelete} className="flex-1 bg-[#ff4d60] text-white font-black py-4 rounded-2xl shadow-lg shadow-red-100 active:bg-red-600 transition-colors">刪除</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default HistoryItem;