import React, { useState, useRef, useEffect } from 'react';

interface VitalPickerProps {
  label: string;
  translation?: string;
  placeholder?: string;
  placeholderTrans?: string;
  value: number | null;
  min: number;
  max: number;
  step?: number;
  unit: string;
  icon: string;
  color: string;
  onChange: (val: number | null) => void;
}

const VitalPicker: React.FC<VitalPickerProps> = ({
  label,
  translation,
  placeholder = '請選擇',
  placeholderTrans,
  value,
  min,
  max,
  step = 1,
  unit,
  icon,
  color,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const options = [];
  for (let i = max; i >= min; i = parseFloat((i - step).toFixed(1))) {
    options.push(i);
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all group" ref={containerRef}>
      <div className="flex justify-between items-start mb-4">
        <div className="flex flex-col">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${color} text-white shadow-lg shadow-inner transition-transform group-hover:scale-110`}>
              <i className={`fas ${icon} text-lg`}></i>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-black text-slate-700 text-lg leading-none whitespace-nowrap">{label}</span>
              {translation && (
                <span className="text-[9px] text-slate-300 font-medium tracking-tight whitespace-nowrap lowercase">
                  {translation}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="text-right flex flex-col items-end">
          <div className="flex items-baseline gap-1 bg-slate-50 px-3 py-1 rounded-xl border border-slate-100 min-w-[80px] justify-center">
            {value !== null ? (
              <>
                <span className="text-2xl font-black text-slate-900 tracking-tighter">
                  {value.toFixed(step === 1 ? 0 : 1)}
                </span>
                <span className="text-[10px] font-bold text-slate-400 uppercase">{unit}</span>
              </>
            ) : (
              <span className="text-sm font-black text-slate-300 py-1.5">—</span>
            )}
          </div>
        </div>
      </div>

      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full bg-slate-50 border-2 border-slate-100 py-3 px-4 rounded-2xl outline-none focus:border-emerald-500 focus:bg-white transition-all cursor-pointer flex items-center justify-center gap-2 ${value === null ? '' : 'text-slate-700 font-black'}`}
        >
          {value === null ? (
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-black text-slate-400">{placeholder}</span>
              {placeholderTrans && (
                <span className="text-[9px] text-slate-300 font-medium lowercase tracking-tight">
                  {placeholderTrans}
                </span>
              )}
            </div>
          ) : (
            <span className="text-lg font-black">{value.toFixed(step === 1 ? 0 : 1)} {unit}</span>
          )}
          <i className={`fas fa-chevron-down text-[10px] transition-transform duration-300 text-slate-300 ${isOpen ? 'rotate-180' : ''} ${value === null ? 'ml-0.5' : ''}`}></i>
        </button>

        {isOpen && (
          <div className="absolute z-[60] left-0 right-0 mt-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="max-h-60 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
              <button
                onClick={() => { onChange(null); setIsOpen(false); }}
                className="w-full py-3 px-4 hover:bg-slate-50 transition-colors border-b border-slate-50 flex items-baseline justify-center gap-1.5"
              >
                <span className="text-base font-black text-slate-400">{placeholder}</span>
                {placeholderTrans && (
                  <span className="text-[9px] text-slate-300 font-medium lowercase">{placeholderTrans}</span>
                )}
              </button>
              {options.map((opt) => (
                <button
                  key={opt}
                  onClick={() => { onChange(opt); setIsOpen(false); }}
                  className={`w-full py-3 px-4 font-black transition-colors border-b border-slate-50 last:border-0 text-lg ${value === opt ? 'bg-emerald-50 text-emerald-600' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  {opt.toFixed(step === 1 ? 0 : 1)} {unit}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      
      <div className="mt-3 flex justify-between px-1">
         <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">MIN: {min}</span>
         <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">MAX: {max}</span>
      </div>
    </div>
  );
};

export default VitalPicker;