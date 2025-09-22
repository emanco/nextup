import React, { useState, useRef, useEffect } from 'react';
import { useMultiTeam } from '../context/MultiTeamContext';
import { ChevronDown, Plus, Edit2, Pin, PinOff, Users, Clock, Trash2 } from 'lucide-react';

export function TeamDropdown() {
  const {
    getAllTeams,
    getActiveTeam,
    createTeam,
    updateTeam,
    deleteTeam,
    switchToTeam,
    isTeamNameUnique
  } = useMultiTeam();

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingTeamId, setEditingTeamId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');

  const dropdownRef = useRef(null);
  const editInputRef = useRef(null);
  const createInputRef = useRef(null);

  const activeTeam = getActiveTeam();
  const allTeams = getAllTeams();

  // Sort teams: pinned first, then by most recent activity
  const sortedTeams = [...allTeams].sort((a, b) => {
    // Pinned teams first
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    
    // Then by most recent activity (lastReset or createdAt)
    const aDate = new Date(a.lastReset || a.createdAt);
    const bDate = new Date(b.lastReset || b.createdAt);
    return bDate - aDate;
  });

  // Filter teams based on search
  const filteredTeams = sortedTeams.filter(team =>
    team.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setEditingTeamId(null);
        setIsCreating(false);
        setSearchTerm('');
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus edit input when editing starts
  useEffect(() => {
    if (editingTeamId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingTeamId]);

  // Focus create input when creating starts
  useEffect(() => {
    if (isCreating && createInputRef.current) {
      createInputRef.current.focus();
    }
  }, [isCreating]);

  const handleTeamSelect = (team) => {
    if (team.id !== activeTeam?.id) {
      switchToTeam(team.id);
    }
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleStartEdit = (team, e) => {
    e.stopPropagation();
    setEditingTeamId(team.id);
    setEditingName(team.name);
  };

  const handleDoubleClick = (team, e) => {
    e.stopPropagation();
    handleStartEdit(team, e);
  };

  const handleSaveEdit = () => {
    const trimmedName = editingName.trim();
    if (trimmedName && isTeamNameUnique(trimmedName, editingTeamId)) {
      updateTeam(editingTeamId, { name: trimmedName });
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

  const handleTogglePin = (team, e) => {
    e.stopPropagation();
    updateTeam(team.id, { isPinned: !team.isPinned });
  };

  const handleDeleteTeam = (team, e) => {
    e.stopPropagation();
    if (confirm(`Are you sure you want to delete "${team.name}"?`)) {
      deleteTeam(team.id);
    }
  };

  const handleCreateTeam = () => {
    const trimmedName = newTeamName.trim();
    if (trimmedName && isTeamNameUnique(trimmedName)) {
      const newTeamId = createTeam(trimmedName);
      switchToTeam(newTeamId);
      setNewTeamName('');
      setIsCreating(false);
      setIsOpen(false);
    }
  };

  const handleCreateKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleCreateTeam();
    } else if (e.key === 'Escape') {
      setIsCreating(false);
      setNewTeamName('');
    }
  };

  const formatLastActivity = (team) => {
    if (!team.lastReset) return 'Never used';
    const date = new Date(team.lastReset);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="team-dropdown relative w-full" ref={dropdownRef}>
      {/* Current Team Display */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors w-full"
      >
        <div className="flex-1 text-left">
          <div className="font-medium text-sm text-gray-900">
            {activeTeam?.name || 'Select Team'}
          </div>
          {activeTeam && (
            <div className="text-xs text-gray-500 flex items-center gap-1">
              <Users size={12} />
              {activeTeam.members?.length || 0} members
            </div>
          )}
        </div>
        <ChevronDown 
          size={16} 
          className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-80 bg-white border border-gray-300 rounded-md shadow-lg z-50 max-h-96 overflow-hidden">
          {/* Search */}
          <div className="p-3 border-b border-gray-200">
            <input
              type="text"
              placeholder="Search teams..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Create New Team */}
          <div className="p-2 border-b border-gray-200">
            {isCreating ? (
              <div className="flex items-center gap-2">
                <input
                  ref={createInputRef}
                  type="text"
                  placeholder="Team name..."
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  onKeyDown={handleCreateKeyDown}
                  className="flex-1 px-2 py-1 text-sm border border-blue-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <button
                  onClick={handleCreateTeam}
                  disabled={!newTeamName.trim() || !isTeamNameUnique(newTeamName.trim())}
                  className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Create
                </button>
                <button
                  onClick={() => {
                    setIsCreating(false);
                    setNewTeamName('');
                  }}
                  className="px-2 py-1 text-xs bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsCreating(true)}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-left hover:bg-blue-50 rounded transition-colors"
              >
                <Plus size={16} className="text-blue-600" />
                <span className="text-blue-600 font-medium">Create New Team</span>
              </button>
            )}
          </div>

          {/* Teams List */}
          <div className="max-h-64 overflow-y-auto">
            {filteredTeams.length === 0 ? (
              <div className="p-4 text-center text-gray-500 text-sm">
                {searchTerm ? 'No teams found' : 'No teams yet'}
              </div>
            ) : (
              filteredTeams.map(team => (
                <div
                  key={team.id}
                  className={`group relative p-3 hover:bg-gray-50 cursor-pointer border-l-2 transition-colors ${
                    team.id === activeTeam?.id ? 'bg-blue-50 border-l-blue-500' : 'border-l-transparent'
                  }`}
                  onClick={() => handleTeamSelect(team)}
                  onDoubleClick={(e) => handleDoubleClick(team, e)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      {editingTeamId === team.id ? (
                        <input
                          ref={editInputRef}
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={handleKeyDown}
                          onBlur={handleSaveEdit}
                          className="w-full px-1 py-1 text-sm border border-blue-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                          onClick={(e) => e.stopPropagation()}
                        />
                      ) : (
                        <div className="flex items-center gap-2">
                          {team.isPinned && (
                            <Pin size={12} className="text-blue-500 flex-shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm text-gray-900 truncate">
                              {team.name}
                            </div>
                            <div className="text-xs text-gray-500 flex items-center gap-3">
                              <span className="flex items-center gap-1">
                                <Users size={10} />
                                {team.members?.length || 0}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock size={10} />
                                {formatLastActivity(team)}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    {editingTeamId !== team.id && (
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => handleTogglePin(team, e)}
                          className="p-1 hover:bg-gray-200 rounded transition-colors"
                          title={team.isPinned ? 'Unpin team' : 'Pin team'}
                        >
                          {team.isPinned ? (
                            <PinOff size={12} className="text-gray-600" />
                          ) : (
                            <Pin size={12} className="text-gray-600" />
                          )}
                        </button>
                        <button
                          onClick={(e) => handleStartEdit(team, e)}
                          className="p-1 hover:bg-gray-200 rounded transition-colors"
                          title="Edit team name"
                        >
                          <Edit2 size={12} className="text-gray-600" />
                        </button>
                        {allTeams.length > 1 && (
                          <button
                            onClick={(e) => handleDeleteTeam(team, e)}
                            className="p-1 hover:bg-red-100 rounded transition-colors"
                            title="Delete team"
                          >
                            <Trash2 size={12} className="text-red-600" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}