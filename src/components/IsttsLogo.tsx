import React from 'react';

interface IsttsLogoProps {
  className?: string;
}

export const IsttsLogo: React.FC<IsttsLogoProps> = ({ className = 'w-9 h-9' }) => {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Informatika iSTTS Geometric Logo"
    >
      {/* Clean geometric badge representing iSTTS Informatics (replaceable with official asset) */}
      <rect width="48" height="48" rx="12" fill="#0F766E" />
      <path d="M12 31L24 11L36 31H12Z" fill="#2DD4BF" />
      <path d="M18 35L24 23L30 35H18Z" fill="#FDE047" />
      <circle cx="24" cy="14" r="3.2" fill="#F97316" />
    </svg>
  );
};
