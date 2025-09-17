import React, { createContext, useContext, useMemo } from 'react';
import { useMultiTeam } from './MultiTeamContext';

const TeamContext = createContext();

export function useTeam() {
  const context = useContext(TeamContext);
  if (!context) {
    throw new Error('useTeam must be used within a TeamProvider');
  }
  return context;
}

export function TeamProvider({ children }) {
  const { getActiveTeam, updateActiveTeamMembers, updateActiveTeam } = useMultiTeam();
  const activeTeam = getActiveTeam();
  
  const teamMembers = activeTeam?.members || [];
  const teamName = activeTeam?.name || '';

  const setTeamMembers = (membersOrUpdater) => {
    if (typeof membersOrUpdater === 'function') {
      const newMembers = membersOrUpdater(teamMembers);
      updateActiveTeamMembers(newMembers);
    } else {
      updateActiveTeamMembers(membersOrUpdater);
    }
  };

  const setTeamName = (nameOrUpdater) => {
    if (typeof nameOrUpdater === 'function') {
      const newName = nameOrUpdater(teamName);
      updateActiveTeam({ name: newName });
    } else {
      updateActiveTeam({ name: nameOrUpdater });
    }
  };
  
  const addTeamMember = (name) => {
    const newMember = {
      id: Date.now().toString(),
      name: name.trim(),
      isAvailable: true,
    };
    setTeamMembers(prev => [...prev, newMember].sort((a, b) => 
      a.name.toLowerCase().localeCompare(b.name.toLowerCase())
    ));
  };

  const addMultipleTeamMembers = (names) => {
    const newMembers = names
      .filter(name => name.trim())
      .map(name => ({
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        name: name.trim(),
        isAvailable: true,
      }));
    
    setTeamMembers(prev => [...prev, ...newMembers].sort((a, b) => 
      a.name.toLowerCase().localeCompare(b.name.toLowerCase())
    ));
  };

  const removeTeamMember = (id) => {
    setTeamMembers(prev => prev.filter(member => member.id !== id));
  };

  const updateTeamMember = (id, updates) => {
    setTeamMembers(prev => 
      prev.map(member => 
        member.id === id ? { ...member, ...updates } : member
      )
    );
  };

  const toggleAvailability = (id) => {
    updateTeamMember(id, { isAvailable: !teamMembers.find(m => m.id === id)?.isAvailable });
  };

  const getAvailableMembers = () => {
    return teamMembers.filter(member => member.isAvailable);
  };

  const generateAvatarColor = (name) => {
    const colors = [
      '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16',
      '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9',
      '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
      '#ec4899', '#f43f5e'
    ];
    
    const index = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[index % colors.length];
  };

  const getInitials = (name) => {
    const words = name.trim().split(' ').filter(word => word.length > 0);
    if (words.length === 1) {
      return words[0].charAt(0).toUpperCase();
    }
    return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
  };

  return (
    <TeamContext.Provider value={{
      teamMembers,
      teamName,
      setTeamName,
      addTeamMember,
      addMultipleTeamMembers,
      removeTeamMember,
      updateTeamMember,
      toggleAvailability,
      getAvailableMembers,
      generateAvatarColor,
      getInitials,
    }}>
      {children}
    </TeamContext.Provider>
  );
}