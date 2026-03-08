
import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'correct' | 'incorrect' | 'default';
  inset?: boolean;
}

const Button: React.FC<ButtonProps> = ({ children, variant = 'default', inset = false, className = '', ...props }) => {
  const baseClasses = 'px-6 py-3 rounded-xl font-semibold transition-all duration-200 ease-in-out focus:outline-none';
  
  const variantClasses = {
    primary: 'text-primary shadow-neumorphic-sm hover:text-primary-dark active:shadow-neumorphic-sm-inset',
    correct: 'text-correct shadow-neumorphic-sm hover:text-emerald-600 active:shadow-neumorphic-sm-inset',
    incorrect: 'text-incorrect shadow-neumorphic-sm hover:text-red-600 active:shadow-neumorphic-sm-inset',
    default: 'text-slate-700 shadow-neumorphic-sm hover:text-slate-900 active:shadow-neumorphic-sm-inset',
  };

  const insetClasses = {
    primary: 'text-primary-dark shadow-neumorphic-sm-inset',
    correct: 'text-emerald-700 shadow-neumorphic-sm-inset',
    incorrect: 'text-red-700 shadow-neumorphic-sm-inset',
    default: 'text-slate-900 shadow-neumorphic-sm-inset',
  };

  const finalClasses = inset ? `${baseClasses} ${insetClasses[variant]} ${className}` : `${baseClasses} ${variantClasses[variant]} ${className}`;

  return (
    <button className={finalClasses} {...props}>
      {children}
    </button>
  );
};

export default Button;
