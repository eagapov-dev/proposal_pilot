import React, { useState, useEffect } from 'react';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'generated', label: 'Generated' },
  { value: 'sent', label: 'Sent' },
  { value: 'interview', label: 'Got Interview' },
  { value: 'hired', label: 'Hired' },
  { value: 'no_response', label: 'No Response' }
];

const STATUS_COLORS = {
  generated: 'bg-gray-100 text-gray-700',
  sent: 'bg-blue-100 text-blue-700',
  interview: 'bg-yellow-100 text-yellow-700',
  hired: 'bg-green-100 text-green-700',
  no_response: 'bg-red-100 text-red-700'
};

export default function HistoryTab() {
  const [history, setHistory] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'GET_HISTORY',
        data: { filter, search }
      });

      if (response?.success && Array.isArray(response.history)) {
        setHistory(response.history);
      } else {
        // Fallback: read directly from storage
        const data = await chrome.storage.local.get('proposal_history');
        const allHistory = data.proposal_history || [];
        let filtered = allHistory;

        if (search) {
          const lowerSearch = search.toLowerCase();
          filtered = filtered.filter(p =>
            p.jobTitle?.toLowerCase().includes(lowerSearch) ||
            p.proposalText?.toLowerCase().includes(lowerSearch)
          );
        }
        if (filter && filter !== 'all') {
          filtered = filtered.filter(p => p.status === filter);
        }

        setHistory(filtered);
      }
    } catch (error) {
      console.error('Error loading history:', error);
      // Last resort: try direct storage read
      try {
        const data = await chrome.storage.local.get('proposal_history');
        setHistory(data.proposal_history || []);
      } catch (e) {
        setHistory([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [filter, search]);

  const handleStatusChange = async (id, newStatus) => {
    try {
      await chrome.runtime.sendMessage({
        type: 'UPDATE_PROPOSAL_STATUS',
        data: { id, status: newStatus }
      });
    } catch (error) {
      console.error('Error updating status via service worker:', error);
      // Fallback: update directly in storage
      try {
        const data = await chrome.storage.local.get('proposal_history');
        const history = data.proposal_history || [];
        const proposal = history.find(p => p.id === id);
        if (proposal) {
          proposal.status = newStatus;
          proposal.statusUpdatedAt = new Date().toISOString();
          await chrome.storage.local.set({ proposal_history: history });
        }
      } catch (e) {
        console.error('Fallback status update failed:', e);
      }
    }
    loadHistory();
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this proposal from history?')) return;
    try {
      const data = await chrome.storage.local.get('proposal_history');
      const history = (data.proposal_history || []).filter(p => p.id !== id);
      await chrome.storage.local.set({ proposal_history: history });
      loadHistory();
    } catch (error) {
      console.error('Error deleting proposal:', error);
    }
  };

  if (loading) {
    return (
      <div className="p-4 flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Filters */}
      <div className="card space-y-3">
        <input
          type="text"
          placeholder="Search proposals..."
          className="input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="flex gap-2 overflow-x-auto">
          {STATUS_OPTIONS.map(option => (
            <button
              key={option.value}
              onClick={() => setFilter(option.value)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                filter === option.value
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* History List */}
      {history.length === 0 ? (
        <div className="card text-center text-gray-500">
          <p>No proposals found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {history.map(proposal => (
            <div key={proposal.id} className="card">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h3 className="font-medium text-sm line-clamp-1">
                    {proposal.jobTitle || 'Untitled Job'}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {new Date(proposal.timestamp).toLocaleDateString()}
                  </p>
                </div>

                <select
                  value={proposal.status}
                  onChange={(e) => handleStatusChange(proposal.id, e.target.value)}
                  className={`text-xs px-2 py-1 rounded ${STATUS_COLORS[proposal.status]}`}
                >
                  {STATUS_OPTIONS.filter(o => o.value !== 'all').map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2 text-xs text-gray-600 mb-2">
                <span className="bg-gray-100 px-2 py-1 rounded">{proposal.template}</span>
                <span className="bg-gray-100 px-2 py-1 rounded">{proposal.tone}</span>
                <span className="bg-gray-100 px-2 py-1 rounded">{proposal.length}</span>
              </div>

              {expandedId === proposal.id ? (
                <>
                  <div className="bg-gray-50 p-2 rounded text-sm whitespace-pre-wrap mb-2">
                    {proposal.proposalText}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleCopy(proposal.proposalText)}
                      className="btn-secondary text-xs flex-1"
                    >
                      📋 Copy
                    </button>
                    <button
                      onClick={() => handleDelete(proposal.id)}
                      className="btn-secondary text-xs text-red-600"
                    >
                      🗑 Delete
                    </button>
                    <button
                      onClick={() => setExpandedId(null)}
                      className="btn-secondary text-xs"
                    >
                      Collapse
                    </button>
                  </div>
                </>
              ) : (
                <button
                  onClick={() => setExpandedId(proposal.id)}
                  className="text-xs text-purple-600 hover:underline"
                >
                  Show proposal
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
