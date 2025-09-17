import React, { useState } from 'react';
import { Modal } from '../../components/Modal';
import { useTeam } from '../../context/TeamContext';
import { Avatar } from '../../components/Avatar';
import { Trash2 } from 'lucide-react';

export function TeamManagementModal({ isOpen, onClose }) {
  const { teamMembers, teamName, setTeamName, addTeamMember, addMultipleTeamMembers, removeTeamMember, generateAvatarColor } = useTeam();
  const [newMemberName, setNewMemberName] = useState('');
  const [bulkMembers, setBulkMembers] = useState('');

  const handleAddMember = (e) => {
    e.preventDefault();
    if (newMemberName.trim()) {
      addTeamMember(newMemberName);
      setNewMemberName('');
    }
  };

  const handleBulkAdd = () => {
    const names = bulkMembers
      .split(/[,\n]/)
      .map(name => name.trim())
      .filter(name => name);
    
    if (names.length > 0) {
      addMultipleTeamMembers(names);
      setBulkMembers('');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Team Management">
      <div className="space-y-6">
        {/* Team Name */}
        <div>
          <h3 className="text-sm font-medium mb-2">Team Name (optional)</h3>
          <input
            type="text"
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            placeholder="Enter team name..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
          />
        </div>

        {/* Add Single Member */}
        <div>
          <h3 className="text-sm font-medium mb-2">Add Team Member</h3>
          <form onSubmit={handleAddMember} className="flex gap-2">
            <input
              type="text"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              placeholder="Enter name..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-md text-sm border-none cursor-pointer font-medium transition-all duration-200"
              disabled={!newMemberName.trim()}
            >
              Add
            </button>
          </form>
        </div>

        {/* Bulk Add */}
        <div>
          <h3 className="text-sm font-medium mb-2">Add Multiple Members</h3>
          <textarea
            value={bulkMembers}
            onChange={(e) => setBulkMembers(e.target.value)}
            placeholder="Paste names separated by commas or new lines..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm h-20 resize-none"
          />
          <button
            onClick={handleBulkAdd}
            className="bg-gray-200 hover:bg-gray-300 text-gray-700 mt-2 px-4 py-2 rounded-md text-sm border-none cursor-pointer font-medium transition-all duration-200"
            disabled={!bulkMembers.trim()}
          >
            Add All
          </button>
        </div>

        {/* Current Team Members */}
        <div>
          <h3 className="text-sm font-medium mb-2">
            Current Team ({teamMembers.length})
          </h3>
          {teamMembers.length === 0 ? (
            <p className="text-sm text-gray-500 italic">No team members yet.</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {teamMembers.map(member => (
                <div key={member.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded">
                  <Avatar 
                    name={member.name} 
                    color={generateAvatarColor(member.name)}
                    size="sm"
                  />
                  <span className="flex-1 text-sm">{member.name}</span>
                  <button
                    onClick={() => removeTeamMember(member.id)}
                    className="p-1 text-red-600 hover:bg-red-50 rounded"
                    title="Remove member"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}