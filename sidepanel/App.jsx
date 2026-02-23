import React, { useState } from 'react';
import GenerateTab from './components/GenerateTab';
import AnalysisTab from './components/AnalysisTab';
// import HistoryTab from './components/HistoryTab';
import TemplatesTab from './components/TemplatesTab';
// import StatsTab from './components/StatsTab';
import SettingsTab from './components/SettingsTab';

const TABS = [
  { id: 'generate', label: 'Generate', icon: '✨' },
  { id: 'analysis', label: 'Analysis', icon: '🔍' },
  // { id: 'history', label: 'History', icon: '📋' },
  { id: 'templates', label: 'Templates', icon: '📝' },
  // { id: 'stats', label: 'Stats', icon: '📊' },
  { id: 'settings', label: 'Settings', icon: '⚙️' }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('generate');

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-4 shadow-lg">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <span>✨</span>
          ProposalPilot
        </h1>
        <p className="text-xs opacity-90 mt-1">AI-Powered Upwork Proposals</p>
      </header>

      {/* Tabs */}
      <nav className="bg-white border-b border-gray-200 px-2 py-1 flex gap-1 overflow-x-auto">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? 'bg-purple-100 text-purple-700'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <span className="mr-1">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Content */}
      <main className="flex-1 overflow-y-auto">
        {activeTab === 'generate' && <GenerateTab />}
        {activeTab === 'analysis' && <AnalysisTab />}
        {/* {activeTab === 'history' && <HistoryTab />} */}
        {activeTab === 'templates' && <TemplatesTab />}
        {/* {activeTab === 'stats' && <StatsTab />} */}
        {activeTab === 'settings' && <SettingsTab />}
      </main>
    </div>
  );
}
