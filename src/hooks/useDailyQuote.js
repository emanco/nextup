import { useState, useEffect } from 'react';
import { useLocalStorage } from './useLocalStorage';
import quotes from '../data/quotes.json';

export function useDailyQuote() {
  const [currentQuote, setCurrentQuote] = useState(null);
  const [quoteHistory, setQuoteHistory] = useLocalStorage('quote-history', []);
  const [lastQuoteDate, setLastQuoteDate] = useLocalStorage('last-quote-date', null);

  useEffect(() => {
    const today = new Date().toDateString();
    
    if (lastQuoteDate !== today) {
      // New day, select a new quote
      selectNewQuote();
      setLastQuoteDate(today);
    } else {
      // Same day, get current quote from history
      const todayQuote = quoteHistory.find(entry => entry.date === today);
      if (todayQuote) {
        const quote = quotes.find(q => 
          q.content === todayQuote.content && q.author === todayQuote.author
        );
        setCurrentQuote(quote);
      } else {
        selectNewQuote();
      }
    }
  }, [lastQuoteDate, quoteHistory, setLastQuoteDate, setQuoteHistory]);

  const selectNewQuote = () => {
    const today = new Date().toDateString();
    
    // Get recently used quotes (last 30 days)
    const recentHistory = quoteHistory.filter(
      entry => new Date(entry.date).getTime() > Date.now() - (30 * 24 * 60 * 60 * 1000)
    );
    
    const usedQuoteContents = new Set(recentHistory.map(entry => entry.content));
    
    // Filter out recently used quotes
    let availableQuotes = quotes.filter(quote => !usedQuoteContents.has(quote.content));
    
    // If all quotes have been used recently, use all quotes
    if (availableQuotes.length === 0) {
      availableQuotes = quotes;
    }
    
    // Select random quote from available ones
    const randomIndex = Math.floor(Math.random() * availableQuotes.length);
    const selectedQuote = availableQuotes[randomIndex];
    
    setCurrentQuote(selectedQuote);
    
    // Update quote history
    setQuoteHistory(prev => [
      ...prev.filter(entry => entry.date !== today), // Remove any existing entry for today
      {
        content: selectedQuote.content,
        author: selectedQuote.author,
        date: today
      }
    ]);
  };

  return {
    currentQuote,
    selectNewQuote
  };
}