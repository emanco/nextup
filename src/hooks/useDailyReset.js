import { useEffect } from 'react';
import { useLocalStorage } from './useLocalStorage';

export function useDailyReset(onReset) {
  const [lastResetDate, setLastResetDate] = useLocalStorage('last-reset-date', null);

  useEffect(() => {
    const today = new Date().toDateString();
    
    if (lastResetDate !== today) {
      // It's a new day, trigger reset
      if (onReset) {
        onReset();
      }
      setLastResetDate(today);
    }
  }, [lastResetDate, setLastResetDate, onReset]);

  const manualReset = () => {
    if (onReset) {
      onReset();
    }
    setLastResetDate(new Date().toDateString());
  };

  return { manualReset };
}