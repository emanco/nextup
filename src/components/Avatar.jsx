import React from 'react';

export function Avatar({ name, color, size = 'md' }) {
  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const sizeClasses = {
    sm: 'w-6 h-6 text-xs',
    md: 'w-8 h-8 text-sm',
    lg: 'w-12 h-12 text-base',
  };

  return (
    <div 
      className={`avatar ${sizeClasses[size]} flex items-center justify-center rounded-full font-semibold text-white`}
      style={{ backgroundColor: color }}
    >
      {getInitials(name)}
    </div>
  );
}