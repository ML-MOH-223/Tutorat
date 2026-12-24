import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Avatar } from '../components/common/Avatar';

export const MessagesPage: React.FC = () => {
  const { tutorId } = useParams();
  const navigate = useNavigate();
  const { tutors, messages, sendMessage } = useApp();
  const [draft, setDraft] = useState('');

  const tutor = tutors.find((t) => t.id === tutorId) ?? tutors[0];
  const thread = messages.filter((m) => m.tutorId === tutor.id);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    sendMessage(tutor.id, draft);
    setDraft('');
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-2rem)] sm:min-h-[820px]">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#ECEAE4] px-4 py-3.5 flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Retour"
          className="w-9 h-9 rounded-full bg-[#F7F6F2] flex items-center justify-center text-[#111827] cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => navigate(`/tuteur/${tutor.id}`)}
          className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
        >
          <Avatar
            src={tutor.avatar}
            alt={tutor.fullName}
            initials={tutor.initials}
            bg={tutor.avatarBg}
            size="sm"
            rounded="full"
          />
          <div className="min-w-0">
            <p className="text-[15px] font-extrabold text-[#111827] leading-tight truncate">
              {tutor.fullName}
            </p>
            <p className="text-[12px] text-[#0D9488] font-medium">
              Tuteur · {tutor.year} · Répond en {tutor.responseTime}
            </p>
          </div>
        </button>
      </header>

      {/* Messages */}
      <div className="flex-1 px-4 py-5 space-y-3 overflow-y-auto pb-24">
        {thread.length === 0 ? (
          <div className="bg-white rounded-[22px] p-5 border border-[#ECEAE4] text-center space-y-1.5 my-8">
            <p className="text-[15px] font-bold text-[#111827]">
              Démarre la discussion avec {tutor.firstName}
            </p>
            <p className="text-[13px] text-[#6B7280]">
              Pose une question sur la salle, le lien visio ou les exercices à préparer.
            </p>
          </div>
        ) : (
          thread.map((msg) => {
            const isStudent = msg.sender === 'student';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isStudent ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[82%] px-4 py-3 rounded-[22px] text-[14px] leading-relaxed ${
                    isStudent
                      ? 'bg-[#2563EB] text-white rounded-br-md'
                      : 'bg-white border border-[#ECEAE4] text-[#111827] rounded-bl-md'
                  }`}
                >
                  {msg.text}
                </div>
                <span className="text-[11px] text-[#9CA3AF] mt-1 px-1">
                  {msg.timestamp}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSend}
        className="fixed sm:absolute bottom-0 left-0 right-0 z-30 bg-white border-t border-[#ECEAE4] px-4 py-3 flex items-center gap-2.5"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Écrire à ${tutor.firstName}...`}
          className="flex-1 bg-[#F7F6F2] rounded-full px-4 py-2.5 text-[14px] text-[#111827] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
        />
        <button
          type="submit"
          aria-label="Envoyer"
          disabled={!draft.trim()}
          className="w-10 h-10 rounded-full bg-[#2563EB] disabled:bg-[#BFDBFE] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
