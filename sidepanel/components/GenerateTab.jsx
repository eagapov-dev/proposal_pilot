import React, { useState, useEffect } from 'react';
import { getAllTemplates } from '../../utils/templates.js';

export default function GenerateTab() {
  const [jobData, setJobData] = useState(null);
  const [template, setTemplate] = useState('general');
  const [tone, setTone] = useState('professional');
  const [length, setLength] = useState('medium');
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Load default settings
    chrome.storage.local.get('settings', (data) => {
      if (data.settings) {
        setTemplate(data.settings.defaultTemplate || 'general');
        setTone(data.settings.defaultTone || 'professional');
        setLength(data.settings.defaultLength || 'medium');
      }
    });

    // Try to load job data: first from storage, then from active tab
    chrome.storage.local.get('currentJobData', async (data) => {
      if (data.currentJobData) {
        setJobData(data.currentJobData);
      } else {
        // No stored data — ask the content script to parse the current page
        try {
          const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (tab?.id && tab.url?.includes('upwork.com/jobs/')) {
            const response = await chrome.tabs.sendMessage(tab.id, { type: 'PARSE_JOB' });
            if (response?.success && response.jobData) {
              setJobData(response.jobData);
              chrome.storage.local.set({ currentJobData: response.jobData });
            }
          }
        } catch (err) {
          console.log('Could not fetch job data from active tab:', err);
        }
      }
    });

    // Listen for storage changes (e.g., when user navigates to a new job)
    const onStorageChanged = (changes) => {
      if (changes.currentJobData?.newValue) {
        setJobData(changes.currentJobData.newValue);
      }
    };
    chrome.storage.onChanged.addListener(onStorageChanged);
    return () => chrome.storage.onChanged.removeListener(onStorageChanged);
  }, []);

  const handleGenerate = async () => {
    if (!jobData) {
      setError('No job data found. Please navigate to an Upwork job page first.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'GENERATE_PROPOSAL',
        data: {
          jobData,
          template,
          tone,
          length,
          additionalInstructions
        }
      });

      if (response.error) {
        setError(response.error);
      } else {
        setResult(response);

        // Auto-save to history
        try {
          await chrome.runtime.sendMessage({
            type: 'SAVE_PROPOSAL',
            data: {
              jobTitle: jobData.title,
              jobUrl: jobData.url,
              proposalText: response.proposalText,
              template,
              tone,
              length
            }
          });
        } catch (saveErr) {
          console.error('Auto-save to history failed:', saveErr);
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to generate proposal');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result.proposalText);
    alert('Copied to clipboard!');
  };

  const handleInsert = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.tabs.sendMessage(tab.id, {
      type: 'INSERT_PROPOSAL',
      text: result.proposalText
    });
  };

  const handleSave = async () => {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'SAVE_PROPOSAL',
        data: {
          jobTitle: jobData.title,
          jobUrl: jobData.url,
          proposalText: result.proposalText,
          template,
          tone,
          length
        }
      });

      if (response.success) {
        alert('Saved to history!');
      } else {
        alert('Failed to save: ' + (response.error || 'Unknown error'));
      }
    } catch (err) {
      alert('Failed to save: ' + err.message);
    }
  };

  const templates = getAllTemplates();

  return (
    <div className="p-4 space-y-4">
      {/* Job Info */}
      {jobData ? (
        <div className="card">
          <h3 className="font-semibold text-sm text-gray-700 mb-2">Current Job</h3>
          <p className="text-sm font-medium">{jobData.title}</p>
          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{jobData.description}</p>
          {jobData.skills && jobData.skills.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {jobData.skills.slice(0, 5).map((skill, i) => (
                <span key={i} className="text-xs bg-gray-100 px-2 py-1 rounded">
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="card bg-yellow-50 border-yellow-200">
          <p className="text-sm text-yellow-800">
            Navigate to an Upwork job page and click "Generate with AI" to load job details.
          </p>
        </div>
      )}

      {/* Generation Options */}
      <div className="card space-y-3">
        <div>
          <label className="label">Template</label>
          <select
            className="select"
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
          >
            {templates.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <p className="text-xs text-gray-500 mt-1">
            {templates.find(t => t.id === template)?.description}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Tone</label>
            <select className="select" value={tone} onChange={(e) => setTone(e.target.value)}>
              <option value="professional">Professional</option>
              <option value="casual">Casual</option>
              <option value="confident">Confident</option>
            </select>
          </div>

          <div>
            <label className="label">Length</label>
            <select className="select" value={length} onChange={(e) => setLength(e.target.value)}>
              <option value="short">Short (~100)</option>
              <option value="medium">Medium (~200)</option>
              <option value="long">Long (~300)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="label">Additional Instructions (Optional)</label>
          <textarea
            className="input"
            rows="2"
            placeholder="e.g., mention specific project experience..."
            value={additionalInstructions}
            onChange={(e) => setAdditionalInstructions(e.target.value)}
          />
        </div>

        <button
          onClick={handleGenerate}
          disabled={loading || !jobData}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <div className="spinner" />
              Generating...
            </>
          ) : (
            <>
              <span>✨</span>
              Generate Proposal
            </>
          )}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="card bg-red-50 border-red-200">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="card space-y-3">
          <h3 className="font-semibold text-gray-700">Generated Proposal</h3>
          <div className="bg-gray-50 p-3 rounded border border-gray-200">
            <p className="text-sm whitespace-pre-wrap">{result.proposalText}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button onClick={handleCopy} className="btn-secondary text-sm">
              📋 Copy
            </button>
            <button onClick={handleInsert} className="btn-secondary text-sm">
              📝 Insert
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button onClick={handleSave} className="btn-secondary text-sm">
              💾 Save to History
            </button>
            <button onClick={handleGenerate} className="btn-secondary text-sm">
              🔄 Regenerate
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
