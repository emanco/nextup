import { useState, useEffect } from 'react';
import { storageAdapter } from '../services/storageAdapter';

export function useLocalStorage(key, initialValue) {
  // Get from storage then return stored value or initialValue
  const [storedValue, setStoredValue] = useState(initialValue);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load initial value from storage
  useEffect(() => {
    const loadInitialValue = async () => {
      try {
        const item = await storageAdapter.getItem(key);
        if (item !== null) {
          setStoredValue(item);
        }
      } catch (error) {
        console.error(`Error reading storage key "${key}":`, error);
      } finally {
        setIsLoaded(true);
      }
    };

    loadInitialValue();
  }, [key]);

  // Return a wrapped version of useState's setter function that persists the new value to storage
  const setValue = async (value) => {
    try {
      // Allow value to be a function so we have the same API as useState
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      await storageAdapter.setItem(key, valueToStore);
    } catch (error) {
      console.error(`Error setting storage key "${key}":`, error);
    }
  };

  return [storedValue, setValue, isLoaded];
}