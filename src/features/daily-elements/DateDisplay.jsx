import React from 'react';

export function DateDisplay() {
  const today = new Date();
  const options = { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  };
  
  const formattedDate = today.toLocaleDateString(undefined, options);

  return (
    <div className="text-center mb-4">
      <h2 className="text-lg font-semibold text-gray-800">
        {formattedDate}
      </h2>
    </div>
  );
}