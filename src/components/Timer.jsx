import React from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { useTimer } from '../hooks/useTimer';

export function Timer({ memberId, onTimerChange, timerState, isCurrentSpeaker = false, defaultMinutes = 1 }) {
  const timer = useTimer(defaultMinutes);

  // Keep latest callback without effect loops
  const onTimerChangeRef = React.useRef(onTimerChange);
  React.useEffect(() => {
    onTimerChangeRef.current = onTimerChange;
  }, [onTimerChange]);

  // Handle external pause commands
  React.useEffect(() => {
    if (timerState?.shouldPause && timer.isRunning) {
      timer.stop();
    }
  }, [timerState?.shouldPause, timer.isRunning]);

  // Handle external reset commands
  React.useEffect(() => {
    if (timerState?.shouldReset) {
      timer.reset(defaultMinutes);
    }
  }, [timerState?.shouldReset, defaultMinutes]);

  // Handle external complete commands
  React.useEffect(() => {
    if (timerState?.shouldComplete && timer.isRunning) {
      timer.complete();
    }
  }, [timerState?.shouldComplete, timer.isRunning]);

  // Handle external start commands
  React.useEffect(() => {
    if (timerState?.shouldStart && !timer.isRunning) {
      timer.start();
    }
  }, [timerState?.shouldStart, timer.isRunning]);

  // Handle timer state being cleared (reset session)
  React.useEffect(() => {
    if (!timerState && (timer.isRunning || timer.timeLeft !== defaultMinutes * 60)) {
      console.log('🔄 Timer state cleared, resetting timer for member:', memberId);
      timer.reset(defaultMinutes);
    }
  }, [timerState, timer.isRunning, timer.timeLeft, defaultMinutes, memberId]);

  React.useEffect(() => {
    if (onTimerChangeRef.current) {
      onTimerChangeRef.current(memberId, {
        isRunning: timer.isRunning,
        isOvertime: timer.isOvertime,
        isCompleting: timer.isCompleting,
        timeLeft: timer.timeLeft,
        formattedTime: timer.formatTime(),
      });
    }
  }, [timer.isRunning, timer.isOvertime, timer.isCompleting, timer.timeLeft, memberId]);

  const getTimerColor = () => {
    if (timer.isOvertime) return '#dc2626'; // red
    if (timer.timeLeft <= 30) return '#f59e0b'; // amber
    return '#059669'; // green
  };

  const strokeDasharray = 2 * Math.PI * 18; // radius = 18
  const strokeDashoffset = (timer.getProgress() / 100) * strokeDasharray;

  return (
    <div className="inline-flex flex-col items-center">
      <div 
        className={`relative ${
          isCurrentSpeaker 
            ? 'cursor-pointer hover:opacity-80' 
            : 'cursor-not-allowed opacity-50'
        }`}
        onClick={isCurrentSpeaker ? (timer.isRunning ? timer.stop : timer.start) : undefined}
        title={
          !isCurrentSpeaker 
            ? 'Only available for current speaker' 
            : (timer.isRunning ? 'Click to stop timer' : 'Click to start timer')
        }
      >
        {/* SVG Donut */}
        <svg width="40" height="40" className="-rotate-90">
          <circle
            cx="20"
            cy="20"
            r="18"
            stroke="#e5e7eb"
            strokeWidth="3"
            fill="transparent"
          />
          <circle
            cx="20"
            cy="20"
            r="18"
            stroke={getTimerColor()}
            strokeWidth="3"
            fill="transparent"
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.3s ease' }}
          />
        </svg>
        
        {/* Timer Display */}
        <div 
          className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold"
          style={{ color: getTimerColor() }}
        >
          {timer.formatTime()}
        </div>
      </div>
      
      {/* Controls */}
      <div className="flex items-center gap-1 mt-1">
        <button
          onClick={timer.isRunning ? timer.stop : timer.start}
          disabled={!isCurrentSpeaker}
          className={`p-1 rounded ${
            isCurrentSpeaker 
              ? 'hover:bg-gray-100 cursor-pointer' 
              : 'opacity-50 cursor-not-allowed'
          }`}
          title={
            !isCurrentSpeaker 
              ? 'Only available for current speaker' 
              : 'Stop/Start'
          }
        >
          {timer.isRunning ? (
            <Pause size={12} />
          ) : (
            <Play size={12} />
          )}
        </button>
        
        <button
          onClick={() => timer.reset(defaultMinutes)}
          disabled={!isCurrentSpeaker}
          className={`p-1 rounded ${
            isCurrentSpeaker 
              ? 'hover:bg-gray-100 cursor-pointer' 
              : 'opacity-50 cursor-not-allowed'
          }`}
          title={
            !isCurrentSpeaker 
              ? 'Only available for current speaker' 
              : 'Reset'
          }
        >
          <RotateCcw size={12} />
        </button>
      </div>
    </div>
  );
}