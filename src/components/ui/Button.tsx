import React from 'react';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'success';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#171C2B] text-white hover:bg-[#232A3E] active:bg-[#101420] border border-transparent shadow-[0_1px_2px_rgba(23,28,43,0.08)]',
  accent:
    'bg-[#C94B50] text-white hover:bg-[#B33E43] active:bg-[#9E3539] border border-transparent shadow-[0_1px_2px_rgba(201,75,80,0.16)]',
  secondary:
    'bg-white text-[#171C2B] hover:bg-[#F6F4EF] active:bg-[#E9E5DC] border border-[#E3DED5] hover:border-[#CFC8BA]',
  ghost:
    'bg-transparent text-[#171C2B] hover:bg-[#E9E5DC]/70 active:bg-[#E9E5DC] border border-transparent',
  success:
    'bg-[#4D896A] text-white hover:bg-[#3F7458] active:bg-[#35634A] border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
  icon: 'h-10 w-10 rounded-xl p-0',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', fullWidth = false, className = '', type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={`inline-flex items-center justify-center font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171C2B]/25 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F4EF] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';
