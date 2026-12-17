import React from 'react';

interface BrandMarkProps {
  variant?: 'light' | 'dark';
}

export const BrandMark: React.FC<BrandMarkProps> = ({ variant = 'light' }) => {
  const textColor = variant === 'dark' ? 'text-white' : 'text-slate-900';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${textColor}`}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="28" height="28" rx="7" fill="#0B192C" />
        <path
          d="M8 9.5H15.5M8 14H19.5M8 18.5H13.5"
          stroke="#34D399"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M17.5 18.5L19.5 20.5L22.5 16.5"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-lg font-bold tracking-tight">LeadRecover AI</span>
    </span>
  );
};
