import React from 'react';
import { BottomNav } from './BottomNav';
import { Toast } from '../common/Toast';

interface MobileShellProps {
  children: React.ReactNode;
  hideBottomNav?: boolean;
}

export const MobileShell: React.FC<MobileShellProps> = ({
  children,
  hideBottomNav = false,
}) => {
  return (
    <div className="min-h-screen w-full bg-[#EFECE6] sm:py-6 sm:px-4 flex justify-center items-start">
      <div className="relative w-full max-w-[430px] min-h-screen sm:min-h-[844px] bg-[#F7F6F2] sm:rounded-[40px] sm:shadow-[0_24px_70px_rgba(15,23,42,0.16)] sm:border-[6px] sm:border-[#111827] flex flex-col overflow-hidden">
        <main
          className={`flex-1 overflow-y-auto ${
            hideBottomNav ? 'pb-8' : 'pb-24'
          }`}
        >
          {children}
        </main>
        <Toast />
        {!hideBottomNav && <BottomNav />}
      </div>
    </div>
  );
};
