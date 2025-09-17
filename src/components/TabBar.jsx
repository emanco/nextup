import React, { useState } from 'react';
import { useMultiTeam } from '../context/MultiTeamContext';

export function TabBar() {
  const { 
    getAllTeams, 
    activeTeamId, 
    switchToTeam, 
    createTeam,
    deleteTeam,
    updateTeam,
    isTeamNameUnique 
  } = useMultiTeam();
  
  const [editingTeamId, setEditingTeamId] = useState(null);
  const [editingName, setEditingName] = useState('');
  
  const teams = getAllTeams();

  const handleTabClick = (teamId) => {
    if (editingTeamId === teamId) return; // Don't switch if editing
    switchToTeam(teamId);
  };

  const handleAddTeam = () => {
    const teamCount = teams.length;
    let baseName = 'New Team';
    let counter = 1;
    let newName = baseName;
    
    // Find unique name
    while (!isTeamNameUnique(newName)) {
      newName = `${baseName} ${counter}`;
      counter++;
    }
    
    const newTeamId = createTeam(newName);
    switchToTeam(newTeamId);
  };

  const handleStartEdit = (team, e) => {
    e.stopPropagation();
    setEditingTeamId(team.id);
    setEditingName(team.name);
  };

  const handleSaveEdit = () => {
    if (editingName.trim() && isTeamNameUnique(editingName.trim(), editingTeamId)) {
      updateTeam(editingTeamId, { name: editingName.trim() });
    }
    setEditingTeamId(null);
    setEditingName('');
  };

  const handleCancelEdit = () => {
    setEditingTeamId(null);
    setEditingName('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSaveEdit();
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };

  const handleDeleteTeam = (teamId, e) => {
    e.stopPropagation();
    if (teams.length > 1 && window.confirm('Are you sure you want to delete this team? This action cannot be undone.')) {
      deleteTeam(teamId);
    }
  };

  if (teams.length === 0) {
    return null; // Loading state
  }

  return (
    <div className="border-b border-gray-200 bg-white">
      <div className="flex flex-wrap items-center gap-1 px-4 py-2 overflow-x-auto min-h-[40px]">
        {teams.map((team) => (
          <div
            key={team.id}
            className={`
              group relative flex items-center gap-2 px-3 py-1.5 rounded-md cursor-pointer 
              transition-all duration-200 min-w-0 flex-shrink-0
              ${activeTeamId === team.id 
                ? 'bg-blue-100 text-blue-800 border border-blue-200' 
                : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-transparent'
              }
            `}
            onClick={() => handleTabClick(team.id)}
          >
            {editingTeamId === team.id ? (
              <input
                type="text"
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                onBlur={handleSaveEdit}
                onKeyDown={handleKeyDown}
                className="bg-transparent border-none outline-none text-sm font-medium min-w-[60px] max-w-[120px]"
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <>
                <span 
                  className="text-sm font-medium truncate max-w-[120px]" 
                  title={team.name}
                >
                  {team.name}
                </span>
                
                {/* Edit/Delete buttons - only show on hover and if more than one team */}
                <div className="hidden group-hover:flex items-center gap-1 ml-1">
                  <button
                    onClick={(e) => handleStartEdit(team, e)}
                    className="p-0.5 rounded text-xs text-gray-500 hover:text-gray-700 hover:bg-white/50"
                    title="Rename team"
                  >
                    ✏️
                  </button>
                  {teams.length > 1 && (
                    <button
                      onClick={(e) => handleDeleteTeam(team.id, e)}
                      className="p-0.5 rounded text-xs text-gray-500 hover:text-red-600 hover:bg-white/50"
                      title="Delete team"
                    >
                      ×
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
        
        {/* Add Team Button */}
        <button
          onClick={handleAddTeam}
          className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-gray-50 text-gray-600 hover:bg-blue-50 hover:text-blue-600 border border-dashed border-gray-300 hover:border-blue-300 transition-all duration-200 text-sm font-medium flex-shrink-0"
          title="Add new team"
        >
          <span className="text-lg leading-none">+</span>
          <span>Add Team</span>
        </button>
      </div>
    </div>
  );
}