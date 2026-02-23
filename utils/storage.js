// Chrome storage wrapper

const STORAGE_KEYS = {
  PROFILE: 'user_profile',
  SETTINGS: 'settings',
  HISTORY: 'proposal_history',
  CUSTOM_TEMPLATES: 'custom_templates',
  STATS: 'stats',
  AI_ANALYSES: 'ai_analyses'
};

export const Storage = {
  // Profile
  async getProfile() {
    const result = await chrome.storage.local.get(STORAGE_KEYS.PROFILE);
    return result[STORAGE_KEYS.PROFILE] || {
      name: '',
      skills: [],
      experienceSummary: '',
      portfolioHighlights: '',
      yearsOfExperience: '',
      hourlyRate: '',
      portfolioUrl: '',
      githubUrl: '',
      linkedinUrl: ''
    };
  },

  async saveProfile(profile) {
    await chrome.storage.local.set({ [STORAGE_KEYS.PROFILE]: profile });
  },

  // Settings
  async getSettings() {
    const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
    return result[STORAGE_KEYS.SETTINGS] || {
      apiKey: '',
      model: 'claude-sonnet-4-20250514',
      defaultTone: 'professional',
      defaultLength: 'medium',
      defaultTemplate: 'general',
      language: 'en'
    };
  },

  async saveSettings(settings) {
    await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: settings });
  },

  // History
  async getHistory() {
    const result = await chrome.storage.local.get(STORAGE_KEYS.HISTORY);
    return result[STORAGE_KEYS.HISTORY] || [];
  },

  async addToHistory(proposal) {
    const history = await this.getHistory();
    const newProposal = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      status: 'generated',
      ...proposal
    };
    history.unshift(newProposal); // Add to beginning

    // Keep only last 1000 proposals to avoid storage limits
    if (history.length > 1000) {
      history.length = 1000;
    }

    await chrome.storage.local.set({ [STORAGE_KEYS.HISTORY]: history });
    await this.updateStats();
    return newProposal;
  },

  async updateProposalStatus(id, status) {
    const history = await this.getHistory();
    const proposal = history.find(p => p.id === id);
    if (proposal) {
      proposal.status = status;
      proposal.statusUpdatedAt = new Date().toISOString();
      await chrome.storage.local.set({ [STORAGE_KEYS.HISTORY]: history });
      await this.updateStats();
    }
  },

  async deleteProposal(id) {
    const history = await this.getHistory();
    const filtered = history.filter(p => p.id !== id);
    await chrome.storage.local.set({ [STORAGE_KEYS.HISTORY]: filtered });
    await this.updateStats();
  },

  async searchHistory(query) {
    const history = await this.getHistory();
    const lowerQuery = query.toLowerCase();
    return history.filter(p =>
      p.jobTitle?.toLowerCase().includes(lowerQuery) ||
      p.proposalText?.toLowerCase().includes(lowerQuery)
    );
  },

  // Custom Templates
  async getCustomTemplates() {
    const result = await chrome.storage.local.get(STORAGE_KEYS.CUSTOM_TEMPLATES);
    return result[STORAGE_KEYS.CUSTOM_TEMPLATES] || [];
  },

  async saveCustomTemplate(template) {
    const templates = await this.getCustomTemplates();
    const newTemplate = {
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      ...template
    };
    templates.push(newTemplate);
    await chrome.storage.local.set({ [STORAGE_KEYS.CUSTOM_TEMPLATES]: templates });
    return newTemplate;
  },

  async updateCustomTemplate(id, updates) {
    const templates = await this.getCustomTemplates();
    const template = templates.find(t => t.id === id);
    if (template) {
      Object.assign(template, updates);
      await chrome.storage.local.set({ [STORAGE_KEYS.CUSTOM_TEMPLATES]: templates });
    }
  },

  async deleteCustomTemplate(id) {
    const templates = await this.getCustomTemplates();
    const filtered = templates.filter(t => t.id !== id);
    await chrome.storage.local.set({ [STORAGE_KEYS.CUSTOM_TEMPLATES]: filtered });
  },

  // Stats
  async updateStats() {
    const history = await this.getHistory();

    const stats = {
      totalGenerated: history.length,
      sent: history.filter(p => p.status === 'sent' || p.status === 'interview' || p.status === 'hired').length,
      interviews: history.filter(p => p.status === 'interview' || p.status === 'hired').length,
      hired: history.filter(p => p.status === 'hired').length,
      noResponse: history.filter(p => p.status === 'no_response').length,

      // Template performance
      byTemplate: {},
      byTone: {},
      byLength: {}
    };

    // Calculate conversion rates
    stats.sentToInterviewRate = stats.sent > 0 ? (stats.interviews / stats.sent * 100).toFixed(1) : 0;
    stats.interviewToHiredRate = stats.interviews > 0 ? (stats.hired / stats.interviews * 100).toFixed(1) : 0;

    // Group by template
    history.forEach(p => {
      const template = p.template || 'general';
      if (!stats.byTemplate[template]) {
        stats.byTemplate[template] = { total: 0, hired: 0 };
      }
      stats.byTemplate[template].total++;
      if (p.status === 'hired') {
        stats.byTemplate[template].hired++;
      }
    });

    await chrome.storage.local.set({ [STORAGE_KEYS.STATS]: stats });
    return stats;
  },

  // AI Analyses — cached by job URL
  async getAiAnalyses() {
    const result = await chrome.storage.local.get(STORAGE_KEYS.AI_ANALYSES);
    return result[STORAGE_KEYS.AI_ANALYSES] || {};
  },

  async getAiAnalysis(jobUrl) {
    if (!jobUrl) return null;
    const analyses = await this.getAiAnalyses();
    const key = this.normalizeJobUrl(jobUrl);
    const entry = analyses[key];
    if (!entry) return null;
    // Expire after 7 days
    if (Date.now() - entry.savedAt > 7 * 24 * 60 * 60 * 1000) {
      delete analyses[key];
      await chrome.storage.local.set({ [STORAGE_KEYS.AI_ANALYSES]: analyses });
      return null;
    }
    return entry;
  },

  async saveAiAnalysis(jobUrl, jobTitle, aiAnalysis, localAnalysis) {
    const analyses = await this.getAiAnalyses();
    const key = this.normalizeJobUrl(jobUrl);
    analyses[key] = {
      jobUrl,
      jobTitle: jobTitle || 'Unknown',
      aiAnalysis,
      localAnalysis: {
        score: localAnalysis?.score,
        recommendation: localAnalysis?.recommendation,
        winProbability: localAnalysis?.winProbability
          ? { level: localAnalysis.winProbability.level, percentage: localAnalysis.winProbability.percentage }
          : null
      },
      savedAt: Date.now()
    };
    // Keep only last 200 analyses
    const keys = Object.keys(analyses);
    if (keys.length > 200) {
      const sorted = keys.sort((a, b) => analyses[a].savedAt - analyses[b].savedAt);
      for (const old of sorted.slice(0, keys.length - 200)) {
        delete analyses[old];
      }
    }
    await chrome.storage.local.set({ [STORAGE_KEYS.AI_ANALYSES]: analyses });
  },

  normalizeJobUrl(url) {
    // Strip query params and hash, keep the path-based job ID
    try {
      const u = new URL(url);
      return u.pathname.replace(/\/$/, '');
    } catch {
      return url;
    }
  },

  async getStats() {
    const result = await chrome.storage.local.get(STORAGE_KEYS.STATS);
    return result[STORAGE_KEYS.STATS] || {
      totalGenerated: 0,
      sent: 0,
      interviews: 0,
      hired: 0,
      noResponse: 0,
      sentToInterviewRate: 0,
      interviewToHiredRate: 0,
      byTemplate: {},
      byTone: {},
      byLength: {}
    };
  }
};
