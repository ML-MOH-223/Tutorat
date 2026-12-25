import React, { useEffect, useState } from 'react';

interface AvatarProps {
  src: string;
  alt: string;
  initials: string;
  bg?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  rounded?: 'full' | '2xl';
  className?: string;
}

const sizeClasses: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'w-10 h-10 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-base',
  xl: 'w-20 h-20 text-lg',
};

export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt,
  initials,
  bg = '#DBEAFE',
  size = 'lg',
  rounded = '2xl',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const shape = rounded === 'full' ? 'rounded-full' : 'rounded-2xl';

  if (failed || !src) {
    return (
      <div
        style={{ backgroundColor: bg }}
        className={`${sizeClasses[size]} ${shape} flex items-center justify-center font-bold text-[#1E3A8A] shrink-0 select-none ${className}`}
        aria-label={alt}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`${sizeClasses[size]} ${shape} object-cover shrink-0 bg-[#E5E7EB] ${className}`}
    />
  );
};
