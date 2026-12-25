import React from 'react';
import { AdminShell } from '../../components/admin/AdminShell';

interface AdminPlaceholderPageProps {
  title: string;
  subtitle: string;
  stepLabel: string;
}

export const AdminPlaceholderPage: React.FC<AdminPlaceholderPageProps> = ({
  title,
  subtitle,
  stepLabel,
}) => {
  return (
    <AdminShell title={title} subtitle={subtitle}>
      <div className="bg-white rounded-2xl border border-[#ECEAE4] p-12 text-center space-y-2 max-w-xl mx-auto mt-6">
        <p className="text-[18px] font-extrabold text-[#111827]">{title}</p>
        <p className="text-[14px] text-[#6B7280]">
          Cette section sera activée à l&apos;<strong>{stepLabel}</strong> du déploiement PromoTutor
          Admin.
        </p>
      </div>
    </AdminShell>
  );
};
