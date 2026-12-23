import React, { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = '' }) => {
  return (
    <div className={`bg-white/80 backdrop-blur-md border border-gray-100 rounded-3xl shadow-sm overflow-hidden ${className}`}>
      {children}
    </div>
  );
};
