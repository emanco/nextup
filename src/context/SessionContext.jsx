import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useMultiTeam } from './MultiTeamContext';
import { useTeamRotation } from '../hooks/useTeamRotation';

const SessionContext = createContext();

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}

export function SessionProvider({ children }) {
  const { getActiveTeam, updateActiveTeamSession, updateActiveTeam } = useMultiTeam();
  const activeTeam = getActiveTeam();
  
  // Local state for immediate UI updates
  const [localSessionData, setLocalSessionData] = useState({
    completedMembers: [],
    currentSpeaker: null,
    sessionStarted: false,
    iceBreaker: null,
  });
  
  // Sync local state with team data on team changes
  useEffect(() => {
    if (activeTeam?.sessionState) {
      setLocalSessionData(activeTeam.sessionState);
    } else {
      setLocalSessionData({
        completedMembers: [],
        currentSpeaker: null,
        sessionStarted: false,
        iceBreaker: null,
      });
    }
  }, [activeTeam?.sessionState, activeTeam?.id]);
  
  // Use local state for UI
  const sessionData = localSessionData;

  const setSessionData = useCallback((updater) => {
    console.log('🔄 setSessionData called with:', updater);
    
    let newSessionData;
    if (typeof updater === 'function') {
      newSessionData = updater(localSessionData);
      console.log('🔄 Function updater - new session data:', newSessionData);
    } else {
      newSessionData = updater;
      console.log('🔄 Direct updater - new session data:', newSessionData);
    }
    
    // Update local state immediately for UI responsiveness
    setLocalSessionData(newSessionData);
    
    // Update localStorage for persistence
    updateActiveTeamSession(newSessionData);
  }, [localSessionData, updateActiveTeamSession]);

  const [memberTimers, setMemberTimers] = useState({}); // In-memory timer states
  const { selectIceBreaker } = useTeamRotation();
  
  // Clear timers when team changes
  useEffect(() => {
    console.log('🔄 Team changed, clearing all timers');
    setMemberTimers({});
  }, [activeTeam?.id]);

  // Per-team daily reset logic
  useEffect(() => {
    if (activeTeam) {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
      
      if (activeTeam.lastReset !== today) {
        console.log('🌅 New day detected for team', activeTeam.name, '- auto-resetting session');
        
        // Clear timers and reset session for new day
        setMemberTimers({});
        setSessionData({
          completedMembers: [],
          currentSpeaker: null,
          sessionStarted: false,
          iceBreaker: null,
        });
        
        // Update the team's lastReset date
        updateActiveTeam({ lastReset: today });
      }
    }
  }, [activeTeam, setSessionData, updateActiveTeam]);

  const resetSession = useCallback(() => {
    console.log('🔄 resetSession called!');
    console.log('🔍 Current sessionData:', sessionData);
    console.log('🔍 Current activeTeam:', activeTeam);
    
    // First, signal all timers to reset
    console.log('⏰ Sending reset signal to all timers');
    setMemberTimers(prev => {
      const updated = {};
      Object.keys(prev).forEach(memberId => {
        updated[memberId] = { ...prev[memberId], shouldReset: true };
      });
      return updated;
    });
    
    // Clear all timers after a brief delay to allow reset to process
    setTimeout(() => {
      console.log('🧹 Clearing all timer states');
      setMemberTimers({});
    }, 100);
    
    // Reset session data
    const resetSessionData = {
      completedMembers: [],
      currentSpeaker: null,
      sessionStarted: false,
      iceBreaker: null,
    };
    
    console.log('🔄 Calling setSessionData with:', resetSessionData);
    setSessionData(resetSessionData);
    
    // Update the team's lastReset date for manual resets
    const today = new Date().toISOString().split('T')[0];
    console.log('🔄 Calling updateActiveTeam with lastReset:', today);
    updateActiveTeam({ lastReset: today });
    
    console.log('✅ resetSession completed');
  }, [setSessionData, updateActiveTeam, sessionData, activeTeam]);

  const startTimerForSpeaker = (speakerId) => {
    if (speakerId) {
      // Start timer for the current speaker
      setTimeout(() => {
        setMemberTimers(prev => ({
          ...prev,
          [speakerId]: { ...prev[speakerId], shouldStart: true }
        }));
        
        // Clear the shouldStart flag after timer responds
        setTimeout(() => {
          setMemberTimers(prev => {
            const updated = { ...prev };
            if (updated[speakerId]) {
              const { shouldStart, ...rest } = updated[speakerId];
              updated[speakerId] = rest;
            }
            return updated;
          });
        }, 100);
      }, 200); // Small delay to ensure timer component is ready
    }
  };

  const startSession = (teamMembers) => {
    const iceBreaker = selectIceBreaker(teamMembers);
    setSessionData(prev => ({
      ...prev,
      sessionStarted: true,
      iceBreaker: iceBreaker?.id || null,
      currentSpeaker: iceBreaker?.id || null,
    }));
    
    // Automatically start timer for the ice-breaker
    startTimerForSpeaker(iceBreaker?.id);
  };

  const selectNextSpeaker = (teamMembers) => {
    // Complete only the current speaker's timer if there is one
    if (sessionData.currentSpeaker) {
      setMemberTimers(prev => ({
        ...prev,
        [sessionData.currentSpeaker]: { 
          ...prev[sessionData.currentSpeaker], 
          shouldComplete: true 
        }
      }));
      
      // Clear the shouldComplete flag after animation
      setTimeout(() => {
        setMemberTimers(prev => {
          const updated = { ...prev };
          if (updated[sessionData.currentSpeaker]) {
            const { shouldComplete, ...rest } = updated[sessionData.currentSpeaker];
            updated[sessionData.currentSpeaker] = rest;
          }
          return updated;
        });
      }, 1000);
    }

    // Mark previous speaker as completed FIRST if there was one
    let updatedCompletedMembers = [...sessionData.completedMembers];
    if (sessionData.currentSpeaker) {
      updatedCompletedMembers = [...sessionData.completedMembers, sessionData.currentSpeaker];
    }

    // Now filter remaining members with the updated completed list
    const availableMembers = teamMembers.filter(member => member.isAvailable);
    const remainingMembers = availableMembers.filter(
      member => !updatedCompletedMembers.includes(member.id)
    );

    if (remainingMembers.length === 0) {
      // All members have spoken
      setSessionData(prev => ({ 
        ...prev, 
        currentSpeaker: null,
        completedMembers: updatedCompletedMembers
      }));
      return null;
    }

    // Select random from remaining members
    const randomIndex = Math.floor(Math.random() * remainingMembers.length);
    const nextSpeaker = remainingMembers[randomIndex];

    // Update session data with both completed members and new current speaker
    setSessionData(prev => ({
      ...prev,
      completedMembers: updatedCompletedMembers,
      currentSpeaker: nextSpeaker.id,
    }));

    // Automatically start timer for the next speaker
    startTimerForSpeaker(nextSpeaker.id);

    return nextSpeaker;
  };

  const markMemberCompleted = (memberId) => {
    setSessionData(prev => ({
      ...prev,
      completedMembers: [...prev.completedMembers.filter(id => id !== memberId), memberId],
      currentSpeaker: prev.currentSpeaker === memberId ? null : prev.currentSpeaker,
    }));
  };

  const isMemberCompleted = (memberId) => {
    return sessionData.completedMembers.includes(memberId);
  };

  const isCurrentSpeaker = (memberId) => {
    return sessionData.currentSpeaker === memberId;
  };

  const isIceBreaker = (memberId) => {
    return sessionData.iceBreaker === memberId;
  };

  // Timer management for individual members
  const setMemberTimer = (memberId, timerState) => {
    setMemberTimers(prev => ({
      ...prev,
      [memberId]: timerState,
    }));
  };

  const getMemberTimer = (memberId) => {
    return memberTimers[memberId] || null;
  };

  const pauseAllTimers = () => {
    setMemberTimers(prev => {
      const updated = {};
      Object.keys(prev).forEach(memberId => {
        if (prev[memberId] && prev[memberId].isRunning) {
          updated[memberId] = { ...prev[memberId], shouldPause: true };
        } else {
          updated[memberId] = prev[memberId];
        }
      });
      return updated;
    });

    // Clear the shouldPause flag after a brief delay to allow timers to respond
    setTimeout(() => {
      setMemberTimers(prev => {
        const updated = {};
        Object.keys(prev).forEach(memberId => {
          if (prev[memberId]) {
            const { shouldPause, ...rest } = prev[memberId];
            updated[memberId] = rest;
          }
        });
        return updated;
      });
    }, 100);
  };

  const completeAllTimers = () => {
    console.log('🎯 completeAllTimers called');
    setMemberTimers(prev => {
      const updated = {};
      console.log('📊 Current member timers:', prev);
      Object.keys(prev).forEach(memberId => {
        if (prev[memberId] && (prev[memberId].isRunning || prev[memberId].timeLeft > 0)) {
          console.log(`⏰ Setting shouldComplete for member ${memberId}:`, prev[memberId]);
          updated[memberId] = { ...prev[memberId], shouldComplete: true };
        } else {
          updated[memberId] = prev[memberId];
        }
      });
      console.log('📊 Updated member timers:', updated);
      return updated;
    });

    // Clear the shouldComplete flag after animation completes
    setTimeout(() => {
      setMemberTimers(prev => {
        const updated = {};
        Object.keys(prev).forEach(memberId => {
          if (prev[memberId]) {
            const { shouldComplete, ...rest } = prev[memberId];
            updated[memberId] = rest;
          }
        });
        return updated;
      });
    }, 1000); // Wait longer for completion animation
  };

  const getRemainingMembersCount = (teamMembers) => {
    const availableMembers = teamMembers.filter(member => member.isAvailable);
    const completedAvailableMembers = sessionData.completedMembers.filter(completedId => 
      availableMembers.some(member => member.id === completedId)
    );
    return availableMembers.length - completedAvailableMembers.length;
  };

  // Effect to notify content script about speaker changes for JIRA filtering
  useEffect(() => {
    if (typeof window !== 'undefined' && window.parent) {
      try {
        // Get the current speaker from the local session data (more up-to-date)
        const currentSpeakerId = sessionData.currentSpeaker || null;
        
        // Send message to parent window (content script)
        window.parent.postMessage({
          action: 'speakerChanged',
          speakerId: currentSpeakerId,
          speakerName: currentSpeakerId, // Pass ID for now, content script will resolve name
          teamId: activeTeam?.id,
          teamName: activeTeam?.name
        }, '*');
        
        console.log('📤 Sent speaker change to content script:', {
          speakerId: currentSpeakerId,
          teamId: activeTeam?.id,
          teamName: activeTeam?.name
        });
      } catch (error) {
        // Silently ignore errors (normal when running standalone)
      }
    }
  }, [sessionData.currentSpeaker, activeTeam?.id, activeTeam?.name]);

  // Effect to notify when session ends
  useEffect(() => {
    if (typeof window !== 'undefined' && window.parent && sessionData.isActive === false) {
      try {
        window.parent.postMessage({
          action: 'sessionEnded'
        }, '*');
        console.log('📤 Sent session ended to content script');
      } catch (error) {
        // Silently ignore errors (normal when running standalone)
      }
    }
  }, [sessionData.isActive]);

  return (
    <SessionContext.Provider value={{
      sessionData,
      startSession,
      selectNextSpeaker,
      markMemberCompleted,
      isMemberCompleted,
      isCurrentSpeaker,
      isIceBreaker,
      resetSession,
      setMemberTimer,
      getMemberTimer,
      pauseAllTimers,
      completeAllTimers,
      getRemainingMembersCount,
    }}>
      {children}
    </SessionContext.Provider>
  );
}