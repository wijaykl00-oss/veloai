import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, leftIcon, className = '', id, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={id}
            className="block text-xs font-medium text-[#171C2B] mb-1.5"
          >
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[#747782]">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={id}
            className={`w-full h-10 ${leftIcon ? 'pl-9' : 'px-3.5'} pr-3.5 text-sm bg-white text-[#171C2B] placeholder:text-[#747782]/70 rounded-xl border ${
              error ? 'border-[#C94B50]' : 'border-[#E3DED5]'
            } focus:outline-none focus:border-[#171C2B] focus:ring-2 focus:ring-[#171C2B]/10 transition-colors duration-150 ${className}`}
            {...props}
          />
        </div>
        {error ? (
          <p className="mt-1 text-xs text-[#C94B50]">{error}</p>
        ) : hint ? (
          <p className="mt-1 text-xs text-[#747782]">{hint}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
