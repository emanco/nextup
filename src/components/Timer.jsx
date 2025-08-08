import React from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { useTimer } from '../hooks/useTimer';

export function Timer({ memberId, onTimerChange, defaultMinutes = 1 }) {
  const timer = useTimer(defaultMinutes);

  React.useEffect(() => {
    if (onTimerChange) {
      onTimerChange(memberId, {
        isRunning: timer.isRunning,
        isOvertime: timer.isOvertime,
        timeLeft: timer.timeLeft,
        formattedTime: timer.formatTime(),
      });
    }
  }, [timer.isRunning, timer.isOvertime, timer.timeLeft, memberId, onTimerChange, timer]);

  const getTimerColor = () => {
    if (timer.isOvertime) return '#dc2626'; // red
    if (timer.timeLeft <= 30) return '#f59e0b'; // amber
    return '#059669'; // green
  };

  const strokeDasharray = 2 * Math.PI * 28; // radius = 28
  const strokeDashoffset = strokeDasharray - (timer.getProgress() / 100) * strokeDasharray;

  return (
    <div className="timer-container">
      <div className="relative">
        {/* SVG Donut */}
        <svg width="60" height="60" className="transform -rotate-90">
          <circle
            cx="30"
            cy="30"
            r="28"
            stroke="#e5e7eb"
            strokeWidth="4"
            fill="transparent"
          />
          <circle
            cx="30"
            cy="30"
            r="28"
            stroke={getTimerColor()}
            strokeWidth="4"
            fill="transparent"
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.3s ease' }}
          />
        </svg>
        
        {/* Timer Display */}
        <div 
          className="absolute inset-0 flex items-center justify-center text-xs font-semibold"
          style={{ color: getTimerColor() }}
        >
          {timer.formatTime()}
        </div>
      </div>
      
      {/* Controls */}
      <div className="flex items-center gap-2 mt-2">
        <button
          onClick={timer.isRunning ? timer.stop : timer.start}
          className="p-1 rounded hover:bg-gray-100"
          title={timer.isRunning ? 'Stop' : 'Start'}
        >
          {timer.isRunning ? (
            <Pause size={14} />
          ) : (
            <Play size={14} />
          )}
        </button>
        
        <button
          onClick={() => timer.reset(defaultMinutes)}
          className="p-1 rounded hover:bg-gray-100"
          title="Reset"
        >
          <RotateCcw size={14} />
        </button>
      </div>
    </div>
  );
}