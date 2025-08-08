import React from 'react';
import { useDailyQuote } from '../../hooks/useDailyQuote';

export function QuoteDisplay() {
  const { currentQuote } = useDailyQuote();

  if (!currentQuote) {
    return null;
  }

  return (
    <div className="card mb-4">
      <blockquote className="text-sm italic text-gray-600 mb-2">
        "{currentQuote.content}"
      </blockquote>
      <cite className="text-xs text-gray-500 font-medium">
        — {currentQuote.author}
      </cite>
    </div>
  );
}