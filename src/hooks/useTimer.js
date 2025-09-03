import { useState, useEffect, useRef } from 'react';

export function useTimer(initialMinutes = 1) {
  const [timeLeft, setTimeLeft] = useState(initialMinutes * 60); // Convert to seconds
  const [isRunning, setIsRunning] = useState(false);
  const [isOvertime, setIsOvertime] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const intervalRef = useRef(null);
  const completionAnimationRef = useRef(null);

  useEffect(() => {
    if (isRunning && !isCompleting) {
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

    return () => {
      clearInterval(intervalRef.current);
      cancelAnimationFrame(completionAnimationRef.current);
    };
  }, [isRunning, isOvertime, isCompleting]);

  const start = () => setIsRunning(true);
  const stop = () => {
    setIsRunning(false);
    setIsCompleting(false);
  };
  
  const complete = () => {
    console.log(`🎬 complete() called. timeLeft: ${timeLeft}, isRunning: ${isRunning}`);
    if (timeLeft <= 0) {
      // Already at zero, just stop
      console.log('⏹️ Timer already at zero, stopping');
      stop();
      return;
    }
    
    console.log(`🚀 Starting completion animation from ${timeLeft} seconds`);
    setIsRunning(false);
    setIsCompleting(true);
    
    const startTime = Date.now();
    const initialTime = timeLeft;
    const duration = 800; // 800ms animation duration
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Ease-out cubic function for smooth deceleration
      const easeOut = 1 - Math.pow(1 - progress, 3);
      
      const newTimeLeft = initialTime * (1 - easeOut);
      setTimeLeft(Math.max(0, newTimeLeft));
      
      if (progress < 1) {
        completionAnimationRef.current = requestAnimationFrame(animate);
      } else {
        console.log('✅ Completion animation finished');
        setIsCompleting(false);
        setTimeLeft(0);
        setIsOvertime(false);
      }
    };
    
    completionAnimationRef.current = requestAnimationFrame(animate);
  };
  
  const reset = (minutes = initialMinutes) => {
    setIsRunning(false);
    setIsCompleting(false);
    setIsOvertime(false);
    setTimeLeft(minutes * 60);
    cancelAnimationFrame(completionAnimationRef.current);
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
    isCompleting,
    start,
    stop,
    complete,
    reset,
    formatTime: () => formatTime(timeLeft),
    getProgress,
  };
}