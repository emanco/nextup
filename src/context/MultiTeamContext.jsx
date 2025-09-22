import React, { createContext, useContext, useCallback, useEffect } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { generateUUID } from '../utils/uuid';
import { storageAdapter } from '../services/storageAdapter';

const MultiTeamContext = createContext();

export function useMultiTeam() {
  const context = useContext(MultiTeamContext);
  if (!context) {
    throw new Error('useMultiTeam must be used within a MultiTeamProvider');
  }
  return context;
}

export function MultiTeamProvider({ children }) {
  // Core multi-team storage structure
  const [teamsData, setTeamsData, isLoaded] = useLocalStorage('teams-data', {
    teams: {},
    activeTeamId: null,
    quotes: [], // Global quotes shared across teams
    appSettings: {} // Global app settings
  });

  // Migration and initialization effect - runs after data is loaded
  useEffect(() => {
    if (!isLoaded) return;

    const initializeTeamsData = async () => {
      // Check if we need to migrate from old storage structure
      if (Object.keys(teamsData.teams).length === 0) {
        console.log('🔄 Checking for legacy data to migrate...');
        
        try {
          // Try to load old data structure
          const oldTeamMembers = await storageAdapter.getItem('team-members');
          const oldTeamName = await storageAdapter.getItem('team-name');
          const oldSessionData = await storageAdapter.getItem('session-data');
          
          if (oldTeamMembers || oldTeamName || oldSessionData) {
            console.log('📦 Migrating legacy data to new multi-team structure');
            
            const defaultTeamId = generateUUID();
            const migratedTeam = {
              id: defaultTeamId,
              name: oldTeamName || 'My Team',
              members: oldTeamMembers || [],
              rotationHistory: [], // Can't migrate this as it's new
              sessionState: oldSessionData || {
                completedMembers: [],
                currentSpeaker: null,
                sessionStarted: false,
                iceBreaker: null,
              },
              lastReset: new Date().toISOString().split('T')[0],
              createdAt: new Date().toISOString(),
              isPinned: false
            };

            setTeamsData({
              teams: { [defaultTeamId]: migratedTeam },
              activeTeamId: defaultTeamId,
              quotes: [],
              appSettings: {}
            });

            // Clean up old storage keys
            await storageAdapter.removeItem('team-members');
            await storageAdapter.removeItem('team-name');
            await storageAdapter.removeItem('session-data');
            
            console.log('✅ Migration completed successfully');
            return;
          }
        } catch (error) {
          console.warn('⚠️ Error during migration, creating fresh team:', error);
        }
        
        // No old data found, create fresh default team
        console.log('🆕 Creating fresh default team');
        const defaultTeamId = generateUUID();
        const defaultTeam = {
          id: defaultTeamId,
          name: 'My Team',
          members: [],
          rotationHistory: [],
          sessionState: {
            completedMembers: [],
            currentSpeaker: null,
            sessionStarted: false,
            iceBreaker: null,
          },
          lastReset: new Date().toISOString().split('T')[0],
          createdAt: new Date().toISOString(),
          isPinned: false
        };

        setTeamsData(prev => ({
          ...prev,
          teams: { [defaultTeamId]: defaultTeam },
          activeTeamId: defaultTeamId
        }));
      }
    };

    initializeTeamsData();
  }, [isLoaded, teamsData.teams, setTeamsData]);

  // Team CRUD operations
  const createTeam = useCallback((name, bypassProCheck = false) => {
    // Free users can only have 1 team
    const existingTeamsCount = Object.keys(teamsData.teams).length;
    if (!bypassProCheck && existingTeamsCount >= 1) {
      throw new Error('REQUIRES_PRO_MULTI_TEAM');
    }

    const teamId = generateUUID();
    const newTeam = {
      id: teamId,
      name: name.trim() || 'New Team',
      members: [],
      rotationHistory: [],
      sessionState: {
        completedMembers: [],
        currentSpeaker: null,
        sessionStarted: false,
        iceBreaker: null,
      },
      lastReset: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      isPinned: false
    };

    setTeamsData(prev => ({
      ...prev,
      teams: {
        ...prev.teams,
        [teamId]: newTeam
      }
    }));

    return teamId;
  }, [setTeamsData, teamsData.teams]);

  const updateTeam = useCallback((teamId, updates) => {
    setTeamsData(prev => ({
      ...prev,
      teams: {
        ...prev.teams,
        [teamId]: {
          ...prev.teams[teamId],
          ...updates
        }
      }
    }));
  }, [setTeamsData]);

  const deleteTeam = useCallback((teamId) => {
    setTeamsData(prev => {
      const newTeams = { ...prev.teams };
      delete newTeams[teamId];
      
      const teamIds = Object.keys(newTeams);
      let newActiveTeamId = prev.activeTeamId;
      
      // If we deleted the active team, switch to another team
      if (prev.activeTeamId === teamId) {
        newActiveTeamId = teamIds.length > 0 ? teamIds[0] : null;
      }

      return {
        ...prev,
        teams: newTeams,
        activeTeamId: newActiveTeamId
      };
    });
  }, [setTeamsData]);

  const switchToTeam = useCallback((teamId) => {
    if (teamsData.teams[teamId] && teamId !== teamsData.activeTeamId) {
      console.log('🔄 Switching teams:', teamsData.activeTeamId, '->', teamId);
      
      // Reset the target team to initial state for simplicity
      const resetSessionState = {
        completedMembers: [],
        currentSpeaker: null,
        sessionStarted: false,
        iceBreaker: null,
      };

      setTeamsData(prev => ({
        ...prev,
        activeTeamId: teamId,
        teams: {
          ...prev.teams,
          [teamId]: {
            ...prev.teams[teamId],
            sessionState: resetSessionState
          }
        }
      }));
    }
  }, [teamsData.teams, teamsData.activeTeamId, setTeamsData]);

  // Get active team data
  const getActiveTeam = useCallback(() => {
    return teamsData.activeTeamId ? teamsData.teams[teamsData.activeTeamId] : null;
  }, [teamsData.activeTeamId, teamsData.teams]);

  // Get all teams as array
  const getAllTeams = useCallback(() => {
    return Object.values(teamsData.teams).sort((a, b) => 
      new Date(a.createdAt) - new Date(b.createdAt)
    );
  }, [teamsData.teams]);

  // Update active team's data
  const updateActiveTeam = useCallback((updates) => {
    if (teamsData.activeTeamId) {
      updateTeam(teamsData.activeTeamId, updates);
    }
  }, [teamsData.activeTeamId, updateTeam]);

  // Update active team's members
  const updateActiveTeamMembers = useCallback((members) => {
    updateActiveTeam({ members });
  }, [updateActiveTeam]);

  // Update active team's session state
  const updateActiveTeamSession = useCallback((sessionState) => {
    updateActiveTeam({ sessionState });
  }, [updateActiveTeam]);

  // Check if team name is unique
  const isTeamNameUnique = useCallback((name, excludeTeamId = null) => {
    const teams = Object.values(teamsData.teams);
    return !teams.some(team => 
      team.name.toLowerCase() === name.toLowerCase() && team.id !== excludeTeamId
    );
  }, [teamsData.teams]);

  const value = {
    // Teams data
    teamsData,
    activeTeamId: teamsData.activeTeamId,
    
    // Team operations
    createTeam,
    updateTeam,
    deleteTeam,
    switchToTeam,
    
    // Active team operations
    getActiveTeam,
    updateActiveTeam,
    updateActiveTeamMembers,
    updateActiveTeamSession,
    
    // Query operations
    getAllTeams,
    isTeamNameUnique,
    
    // Global data operations
    updateQuotes: (quotes) => setTeamsData(prev => ({ ...prev, quotes })),
    updateAppSettings: (settings) => setTeamsData(prev => ({ ...prev, appSettings: { ...prev.appSettings, ...settings } }))
  };

  return (
    <MultiTeamContext.Provider value={value}>
      {children}
    </MultiTeamContext.Provider>
  );
}