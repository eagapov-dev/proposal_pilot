import React, { useState, useEffect } from 'react';
import CVParser from './CVParser';

export default function SettingsTab() {
  const [profile, setProfile] = useState({
    name: '',
    skills: '',
    experienceSummary: '',
    portfolioHighlights: '',
    yearsOfExperience: '',
    hourlyRate: '',
    portfolioUrl: '',
    githubUrl: '',
    linkedinUrl: ''
  });

  const [settings, setSettings] = useState({
    apiKey: '',
    model: 'claude-sonnet-4-20250514',
    defaultTone: 'professional',
    defaultLength: 'medium',
    defaultTemplate: 'general',
    language: 'en'
  });

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const handleCVParsed = (parsedData) => {
    // Update profile with parsed CV data (preserve existing links)
    setProfile(prev => ({
      ...prev,
      name: parsedData.name || prev.name,
      skills: Array.isArray(parsedData.skills)
        ? parsedData.skills.join(', ')
        : parsedData.skills || prev.skills,
      experienceSummary: parsedData.experienceSummary || prev.experienceSummary,
      portfolioHighlights: parsedData.portfolioHighlights || prev.portfolioHighlights,
      yearsOfExperience: parsedData.yearsOfExperience || prev.yearsOfExperience,
      hourlyRate: parsedData.hourlyRate || prev.hourlyRate
    }));

    // Show success message
    alert('✅ CV parsed successfully! Review and save the information below.');
  };

  const loadData = async () => {
    // Load profile
    const profileData = await chrome.storage.local.get('user_profile');
    if (profileData.user_profile) {
      const p = profileData.user_profile;
      setProfile({
        name: p.name || '',
        skills: Array.isArray(p.skills) ? p.skills.join(', ') : '',
        experienceSummary: p.experienceSummary || '',
        portfolioHighlights: p.portfolioHighlights || '',
        yearsOfExperience: p.yearsOfExperience || '',
        hourlyRate: p.hourlyRate || '',
        portfolioUrl: p.portfolioUrl || '',
        githubUrl: p.githubUrl || '',
        linkedinUrl: p.linkedinUrl || ''
      });
    }

    // Load settings
    const settingsData = await chrome.storage.local.get('settings');
    if (settingsData.settings) {
      setSettings(settingsData.settings);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);

    try {
      // Save profile
      await chrome.storage.local.set({
        user_profile: {
          name: profile.name,
          skills: profile.skills.split(',').map(s => s.trim()).filter(Boolean),
          experienceSummary: profile.experienceSummary,
          portfolioHighlights: profile.portfolioHighlights,
          yearsOfExperience: profile.yearsOfExperience,
          hourlyRate: profile.hourlyRate,
          portfolioUrl: profile.portfolioUrl,
          githubUrl: profile.githubUrl,
          linkedinUrl: profile.linkedinUrl
        }
      });

      // Save settings
      await chrome.storage.local.set({ settings });

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Error saving:', error);
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4">
      <form onSubmit={handleSave} className="space-y-4">
        {/* CV Parser - Quick Setup */}
        <CVParser onParsed={handleCVParsed} />

        {/* API Settings */}
        <div className="card space-y-3">
          <h3 className="font-semibold text-gray-700">API Settings</h3>

          <div>
            <label className="label">
              Anthropic API Key
              <span className="text-red-500 ml-1">*</span>
              <a
                href="https://console.anthropic.com/settings/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="ml-2 text-xs text-purple-600 hover:underline"
              >
                Get API Key →
              </a>
            </label>
            <input
              type="password"
              className="input font-mono text-sm"
              placeholder="sk-ant-..."
              value={settings.apiKey}
              onChange={(e) => setSettings({ ...settings, apiKey: e.target.value })}
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Required to use ProposalPilot. Your key is stored locally and never shared.
            </p>
          </div>

          <div>
            <label className="label">Model</label>
            <select
              className="select"
              value={settings.model}
              onChange={(e) => setSettings({ ...settings, model: e.target.value })}
            >
              <option value="claude-sonnet-4-20250514">
                Claude Sonnet 4 (Recommended)
              </option>
              <option value="claude-haiku-4-5-20251001">
                Claude Haiku 4.5 (Faster, Cheaper)
              </option>
            </select>
          </div>
        </div>

        {/* Freelancer Profile */}
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-700">Freelancer Profile</h3>
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">Optional</span>
          </div>
          <p className="text-xs text-gray-600">
            Fill your profile for better proposal generation. Or use "Upload CV" above to autofill.
          </p>

          <div>
            <label className="label">Name</label>
            <input
              type="text"
              className="input"
              placeholder="Your name"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Primary Skills (comma-separated)</label>
            <input
              type="text"
              className="input"
              placeholder="React, Node.js, TypeScript, PostgreSQL"
              value={profile.skills}
              onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
            />
            <p className="text-xs text-gray-500 mt-1">Optional: Fill this for better proposal generation</p>
          </div>

          <div>
            <label className="label">Experience Summary (2-3 sentences)</label>
            <textarea
              className="input"
              rows="3"
              placeholder="Brief overview of your experience and expertise..."
              value={profile.experienceSummary}
              onChange={(e) => setProfile({ ...profile, experienceSummary: e.target.value })}
            />
            <p className="text-xs text-gray-500 mt-1">Optional: Fill this for better proposal generation</p>
          </div>

          <div>
            <label className="label">Key Projects / Portfolio Highlights</label>
            <textarea
              className="input"
              rows="3"
              placeholder="Mention 2-3 relevant projects or achievements..."
              value={profile.portfolioHighlights}
              onChange={(e) => setProfile({ ...profile, portfolioHighlights: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Years of Experience</label>
              <input
                type="text"
                className="input"
                placeholder="5+"
                value={profile.yearsOfExperience}
                onChange={(e) => setProfile({ ...profile, yearsOfExperience: e.target.value })}
              />
            </div>

            <div>
              <label className="label">Hourly Rate ($)</label>
              <input
                type="text"
                className="input"
                placeholder="50"
                value={profile.hourlyRate}
                onChange={(e) => setProfile({ ...profile, hourlyRate: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label">Portfolio URL</label>
            <input
              type="url"
              className="input"
              placeholder="https://yourportfolio.com"
              value={profile.portfolioUrl}
              onChange={(e) => setProfile({ ...profile, portfolioUrl: e.target.value })}
            />
          </div>

          <div>
            <label className="label">GitHub URL</label>
            <input
              type="url"
              className="input"
              placeholder="https://github.com/username"
              value={profile.githubUrl}
              onChange={(e) => setProfile({ ...profile, githubUrl: e.target.value })}
            />
          </div>

          <div>
            <label className="label">LinkedIn URL</label>
            <input
              type="url"
              className="input"
              placeholder="https://linkedin.com/in/username"
              value={profile.linkedinUrl}
              onChange={(e) => setProfile({ ...profile, linkedinUrl: e.target.value })}
            />
          </div>
        </div>

        {/* Default Generation Settings */}
        <div className="card space-y-3">
          <h3 className="font-semibold text-gray-700">Default Generation Settings</h3>

          <div>
            <label className="label">Default Tone</label>
            <select
              className="select"
              value={settings.defaultTone}
              onChange={(e) => setSettings({ ...settings, defaultTone: e.target.value })}
            >
              <option value="professional">Professional</option>
              <option value="casual">Casual</option>
              <option value="confident">Confident</option>
            </select>
          </div>

          <div>
            <label className="label">Default Length</label>
            <select
              className="select"
              value={settings.defaultLength}
              onChange={(e) => setSettings({ ...settings, defaultLength: e.target.value })}
            >
              <option value="short">Short (~100 words)</option>
              <option value="medium">Medium (~200 words)</option>
              <option value="long">Long (~300 words)</option>
            </select>
          </div>

          <div>
            <label className="label">Default Template</label>
            <select
              className="select"
              value={settings.defaultTemplate}
              onChange={(e) => setSettings({ ...settings, defaultTemplate: e.target.value })}
            >
              <option value="general">General</option>
              <option value="webdev">Web Development</option>
              <option value="mobile">Mobile Development</option>
              <option value="design">Design</option>
              <option value="data">Data & Scraping</option>
              <option value="writing">Writing & Content</option>
            </select>
          </div>
        </div>

        {/* Save Button */}
        <div className="sticky bottom-0 bg-gray-50 p-4 -mx-4 -mb-4 border-t border-gray-200">
          <button
            type="submit"
            disabled={saving}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <div className="spinner" />
                Saving...
              </>
            ) : saved ? (
              <>
                <span>✓</span>
                Saved!
              </>
            ) : (
              <>
                <span>💾</span>
                Save Settings
              </>
            )}
          </button>
          <p className="text-xs text-center text-gray-500 mt-2">
            You can save just the API key, or fill the profile later
          </p>
        </div>
      </form>
    </div>
  );
}
