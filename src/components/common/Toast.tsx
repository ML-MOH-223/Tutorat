import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const Toast: React.FC = () => {
  const { toast } = useApp();
  if (!toast) return null;

  return (
    <div className="fixed sm:absolute bottom-24 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2.5rem)] max-w-[360px] pointer-events-none">
      <div className="bg-[#111827] text-white text-[13px] font-semibold px-4 py-3 rounded-2xl shadow-lg flex items-center gap-2.5">
        <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
        <span>{toast.message}</span>
      </div>
    </div>
  );
};
