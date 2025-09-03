import React from 'react';
import { useTimer } from '../hooks/useTimer';

export function AvatarWithTimer({ 
  name, 
  color, 
  size = 'sm',
  memberId,
  onTimerChange,
  timerState,
  isCurrentSpeaker = false,
  defaultMinutes = 1,
  showTimer = false
}) {
  const timer = useTimer(defaultMinutes);

  // Keep the latest onTimerChange without causing effect loops on identity changes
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
    if (timerState?.shouldComplete) {
      console.log(`🔄 Timer ${memberId} received shouldComplete command. isRunning: ${timer.isRunning}, timeLeft: ${timer.timeLeft}`);
      if (timer.isRunning || timer.timeLeft > 0) {
        console.log(`✅ Calling complete() for timer ${memberId}`);
        timer.complete();
      }
    }
  }, [timerState?.shouldComplete, timer.isRunning, timer.timeLeft, memberId]);

  // Handle external start commands
  React.useEffect(() => {
    if (timerState?.shouldStart && !timer.isRunning) {
      timer.start();
    }
  }, [timerState?.shouldStart, timer.isRunning]);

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

  const getInitials = (name) => {
    const words = name.trim().split(' ').filter(word => word.length > 0);
    if (words.length === 1) {
      return words[0].charAt(0).toUpperCase();
    }
    return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
  };

  const getTimerColor = () => {
    if (timer.isOvertime) return '#ffffff'; // red
    if (timer.timeLeft <= 30) return '#ffffff'; // amber
    return '#ffffff'; // green
  };

  const sizeConfig = {
    sm: { avatar: 'w-6 h-6 text-xs', svg: 32, center: 18, radius: 14, strokeWidth: 2 },
    md: { avatar: 'w-8 h-8 text-sm', svg: 40, center: 20, radius: 17, strokeWidth: 4 },
    lg: { avatar: 'w-12 h-12 text-base', svg: 56, center: 28, radius: 26, strokeWidth: 2 },
  };

  const config = sizeConfig[size];
  const strokeDasharray = 2 * Math.PI * config.radius;
  const strokeDashoffset = (timer.getProgress() / 100) * strokeDasharray;

  const handleClick = () => {
    if (isCurrentSpeaker && showTimer) {
      timer.isRunning ? timer.stop() : timer.start();
    }
  };

  return (
    <div className="relative inline-block">
      <div 
        className={`relative ${config.avatar} flex items-center justify-center rounded-full text-white relative z-10 mx-1 my-1 ${
          showTimer ? 'cursor-pointer' : ''
        }`}
        style={{ backgroundColor: color }}
        onClick={handleClick}
        title={
          showTimer && isCurrentSpeaker 
            ? (timer.isRunning ? 'Click to stop timer' : 'Click to start timer')
            : undefined
        }
      >
        {getInitials(name)}
      </div>

        <div className="absolute inset-0 flex justify-center">
                <svg
                    width={config.svg}
                    height={config.svg}
                    className="absolute inset-0 -rotate-90"
                >
                    <circle
                        cx={config.center}
                        cy={config.center}
                        r={config.radius}
                        stroke={color}
                        strokeWidth={config.strokeWidth+2}
                        fill="transparent"
                    />
                    <circle
                        cx={config.center}
                        cy={config.center}
                        r={config.radius}
                        stroke={getTimerColor()}
                        strokeWidth={config.strokeWidth}
                        fill="transparent"
                        strokeDasharray={strokeDasharray}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        style={{ transition: 'stroke-dashoffset 0.3s ease-in-out' }}
                    />
                </svg>
        </div>
    </div>
  );
}