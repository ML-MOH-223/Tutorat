import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, CheckCheck, CheckCircle2, MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { notifications, markNotificationRead, markAllNotificationsRead } = useApp();

  return (
    <div className="px-5 pt-5 pb-8 space-y-5">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Retour"
            className="w-10 h-10 rounded-full bg-white border border-[#ECEAE4] flex items-center justify-center text-[#111827] shadow-xs cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-[22px] font-extrabold text-[#111827]">Notifications</h1>
        </div>

        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#2563EB] hover:underline cursor-pointer"
        >
          <CheckCheck className="w-4 h-4" />
          Tout lire
        </button>
      </header>

      <div className="space-y-3">
        {notifications.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              markNotificationRead(item.id);
              navigate(item.targetRoute);
            }}
            className={`w-full rounded-[22px] p-4 border text-left flex items-start gap-3.5 transition-colors cursor-pointer ${
              item.read
                ? 'bg-white border-[#ECEAE4]'
                : 'bg-[#EFF6FF]/60 border-[#BFDBFE]'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                item.type === 'confirmed'
                  ? 'bg-[#E6F7F5] text-[#0D9488]'
                  : item.type === 'message'
                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                  : 'bg-[#FFF7ED] text-[#F97316]'
              }`}
            >
              {item.type === 'confirmed' ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : item.type === 'message' ? (
                <MessageCircle className="w-5 h-5" />
              ) : (
                <Bell className="w-5 h-5" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[14.5px] font-bold text-[#111827] leading-snug">
                  {item.title}
                </p>
                {!item.read && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F97316] shrink-0 mt-1.5" />
                )}
              </div>
              <p className="text-[13px] text-[#52525B] mt-1">{item.body}</p>
              <p className="text-[11.5px] text-[#9CA3AF] mt-1.5">{item.timeLabel}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
