import { useState, useEffect, useRef } from 'react';

export function useTimer(initialMinutes = 1) {
  const [timeLeft, setTimeLeft] = useState(initialMinutes * 60); // Convert to seconds
  const [isRunning, setIsRunning] = useState(false);
  const [isOvertime, setIsOvertime] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prevTime) => {
          const newTime = prevTime - 1;
          if (newTime <= 0 && !isOvertime) {
            setIsOvertime(true);
          }
          return newTime;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }

    return () => clearInterval(intervalRef.current);
  }, [isRunning, isOvertime]);

  const start = () => setIsRunning(true);
  const stop = () => setIsRunning(false);
  const reset = (minutes = initialMinutes) => {
    setIsRunning(false);
    setIsOvertime(false);
    setTimeLeft(minutes * 60);
  };

  const formatTime = (seconds) => {
    const absSeconds = Math.abs(seconds);
    const mins = Math.floor(absSeconds / 60);
    const secs = absSeconds % 60;
    const formattedTime = `${mins}:${secs.toString().padStart(2, '0')}`;
    return seconds < 0 ? `+${formattedTime}` : formattedTime;
  };

  const getProgress = () => {
    const totalSeconds = initialMinutes * 60;
    if (timeLeft > 0) {
      return ((totalSeconds - timeLeft) / totalSeconds) * 100;
    }
    return 100;
  };

  return {
    timeLeft,
    isRunning,
    isOvertime,
    start,
    stop,
    reset,
    formatTime: () => formatTime(timeLeft),
    getProgress,
  };
}