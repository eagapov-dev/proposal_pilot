import React, { useState, useEffect } from 'react';

export default function StatsTab() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    setLoading(true);
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_STATS' });
      if (response.success) {
        setStats(response.stats);
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-4 flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="p-4">
        <div className="card text-center text-gray-500">
          No statistics available yet
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Overview Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="card text-center">
          <div className="text-3xl font-bold text-purple-600">{stats.totalGenerated}</div>
          <div className="text-xs text-gray-600 mt-1">Total Generated</div>
        </div>

        <div className="card text-center">
          <div className="text-3xl font-bold text-blue-600">{stats.sent}</div>
          <div className="text-xs text-gray-600 mt-1">Sent</div>
        </div>

        <div className="card text-center">
          <div className="text-3xl font-bold text-yellow-600">{stats.interviews}</div>
          <div className="text-xs text-gray-600 mt-1">Interviews</div>
        </div>

        <div className="card text-center">
          <div className="text-3xl font-bold text-green-600">{stats.hired}</div>
          <div className="text-xs text-gray-600 mt-1">Hired</div>
        </div>
      </div>

      {/* Conversion Rates */}
      <div className="card">
        <h3 className="font-semibold text-sm text-gray-700 mb-3">Conversion Rates</h3>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-600">Sent → Interview</span>
              <span className="font-semibold">{stats.sentToInterviewRate}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-yellow-600 h-2 rounded-full"
                style={{ width: `${Math.min(stats.sentToInterviewRate, 100)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-600">Interview → Hired</span>
              <span className="font-semibold">{stats.interviewToHiredRate}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-green-600 h-2 rounded-full"
                style={{ width: `${Math.min(stats.interviewToHiredRate, 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Template Performance */}
      {Object.keys(stats.byTemplate).length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-sm text-gray-700 mb-3">Template Performance</h3>
          <div className="space-y-2">
            {Object.entries(stats.byTemplate)
              .sort((a, b) => b[1].total - a[1].total)
              .map(([template, data]) => {
                const hireRate = data.total > 0 ? (data.hired / data.total * 100).toFixed(1) : 0;
                return (
                  <div key={template} className="flex items-center justify-between text-sm">
                    <div className="flex-1">
                      <div className="font-medium capitalize">{template}</div>
                      <div className="text-xs text-gray-500">
                        {data.total} generated · {data.hired} hired
                      </div>
                    </div>
                    <div className="text-sm font-semibold text-purple-600">
                      {hireRate}%
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Tips */}
      <div className="card bg-blue-50 border-blue-200">
        <h3 className="font-semibold text-sm text-blue-800 mb-2">💡 Tips</h3>
        <ul className="text-xs text-blue-700 space-y-1">
          <li>• Update proposal statuses to get accurate conversion rates</li>
          <li>• Try different templates to find what works best</li>
          <li>• Industry average response rate is 5-10%</li>
        </ul>
      </div>

      {/* Refresh */}
      <button onClick={loadStats} className="btn-secondary w-full text-sm">
        🔄 Refresh Stats
      </button>
    </div>
  );
}
