import React from 'react';

export type BadgeVariant = 'neutral' | 'accent' | 'success' | 'dark' | 'outline';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-[#E9E5DC] text-[#171C2B] border border-transparent',
  accent: 'bg-[#C94B50]/10 text-[#B33E43] border border-[#C94B50]/20',
  success: 'bg-[#4D896A]/10 text-[#386B51] border border-[#4D896A]/20',
  dark: 'bg-[#171C2B] text-white border border-transparent',
  outline: 'bg-white text-[#747782] border border-[#E3DED5]',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium leading-5 ${variantClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
