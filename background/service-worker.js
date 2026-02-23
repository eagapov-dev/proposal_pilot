// Background service worker
// Handles API calls, storage operations, and message routing

import { ClaudeAPI, RateLimiter } from '../utils/api.js';
import { Storage } from '../utils/storage.js';
import { buildSystemPrompt, buildUserPrompt } from '../utils/prompts.js';
import { getTemplate } from '../utils/templates.js';

const rateLimiter = new RateLimiter(10, 60000); // 10 requests per minute

// Message handler
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message.type);

  switch (message.type) {
    case 'GENERATE_PROPOSAL':
      handleGenerateProposal(message.data)
        .then(sendResponse)
        .catch(error => sendResponse({ error: error.message }));
      return true; // Keep channel open for async response

    case 'SAVE_PROPOSAL':
      handleSaveProposal(message.data)
        .then(sendResponse)
        .catch(error => sendResponse({ error: error.message }));
      return true;

    case 'GET_HISTORY':
      handleGetHistory(message.data)
        .then(sendResponse)
        .catch(error => sendResponse({ error: error.message }));
      return true;

    case 'UPDATE_PROPOSAL_STATUS':
      handleUpdateStatus(message.data)
        .then(sendResponse)
        .catch(error => sendResponse({ error: error.message }));
      return true;

    case 'GET_STATS':
      handleGetStats()
        .then(sendResponse)
        .catch(error => sendResponse({ error: error.message }));
      return true;

    case 'ANALYZE_CLIENT':
      handleAnalyzeClient(message.data)
        .then(sendResponse)
        .catch(error => sendResponse({ error: error.message }));
      return true;

    case 'OPEN_SIDEPANEL':
      handleOpenSidePanel(sender.tab?.id)
        .then(sendResponse)
        .catch(error => sendResponse({ error: error.message }));
      return true;

    case 'PING':
      sendResponse({ status: 'ok' });
      return false;

    default:
      sendResponse({ error: 'Unknown message type' });
      return false;
  }
});

// Generate proposal using Claude API
async function handleGenerateProposal({ jobData, template, tone, length, additionalInstructions }) {
  try {
    // Rate limiting check
    if (!rateLimiter.canMakeRequest()) {
      const waitTime = Math.ceil(rateLimiter.getTimeUntilNextRequest() / 1000);
      throw new Error(`Rate limit exceeded. Please wait ${waitTime} seconds.`);
    }

    // Get settings and profile
    const settings = await Storage.getSettings();
    const profile = await Storage.getProfile();

    if (!settings.apiKey) {
      throw new Error('API key not configured. Please add your Anthropic API key in Settings.');
    }

    // Build prompts
    const templateData = getTemplate(template);
    const systemPrompt = buildSystemPrompt(templateData, tone);
    const userPrompt = buildUserPrompt(jobData, profile, {
      tone,
      length,
      additionalInstructions
    });

    // Call Claude API
    const api = new ClaudeAPI(settings.apiKey, settings.model);
    const proposalText = await api.generateProposal(systemPrompt, userPrompt);

    rateLimiter.recordRequest();

    return {
      success: true,
      proposalText,
      metadata: {
        jobTitle: jobData.title,
        jobUrl: jobData.url,
        template,
        tone,
        length,
        generatedAt: new Date().toISOString()
      }
    };

  } catch (error) {
    console.error('Error generating proposal:', error);
    let userMessage = error.message;
    if (error.message.includes('rate limit') || error.message.includes('rate_limit')) {
      userMessage = 'API rate limit reached. Please wait 1-2 minutes and try again.';
    }
    return {
      success: false,
      error: userMessage
    };
  }
}

// Save proposal to history
async function handleSaveProposal(proposalData) {
  try {
    const saved = await Storage.addToHistory(proposalData);
    return { success: true, proposal: saved };
  } catch (error) {
    console.error('Error saving proposal:', error);
    return { success: false, error: error.message };
  }
}

// Get proposal history
async function handleGetHistory({ filter, search }) {
  try {
    let history = await Storage.getHistory();

    // Apply search
    if (search) {
      const lowerSearch = search.toLowerCase();
      history = history.filter(p =>
        p.jobTitle?.toLowerCase().includes(lowerSearch) ||
        p.proposalText?.toLowerCase().includes(lowerSearch)
      );
    }

    // Apply status filter
    if (filter && filter !== 'all') {
      history = history.filter(p => p.status === filter);
    }

    return { success: true, history };
  } catch (error) {
    console.error('Error getting history:', error);
    return { success: false, error: error.message };
  }
}

// Update proposal status
async function handleUpdateStatus({ id, status }) {
  try {
    await Storage.updateProposalStatus(id, status);
    return { success: true };
  } catch (error) {
    console.error('Error updating status:', error);
    return { success: false, error: error.message };
  }
}

// Get statistics
async function handleGetStats() {
  try {
    const stats = await Storage.getStats();
    return { success: true, stats };
  } catch (error) {
    console.error('Error getting stats:', error);
    return { success: false, error: error.message };
  }
}

// Analyze client & job using AI
async function handleAnalyzeClient({ jobData, localAnalysis }) {
  try {
    if (!rateLimiter.canMakeRequest()) {
      const waitTime = Math.ceil(rateLimiter.getTimeUntilNextRequest() / 1000);
      throw new Error(`Rate limit exceeded. Please wait ${waitTime} seconds.`);
    }

    const settings = await Storage.getSettings();
    if (!settings.apiKey) {
      throw new Error('API key not configured. Please add your Anthropic API key in Settings.');
    }

    const clientInfo = jobData.clientInfo;
    const clientSummary = typeof clientInfo === 'string' ? clientInfo : clientInfo?.summary;

    const systemPrompt = `You are an expert Upwork freelancer advisor. Analyze the job posting and client profile, then provide actionable insights. Be concise, specific, and practical. Reply in the SAME LANGUAGE as the job description.

Format your response as JSON with this exact structure:
{
  "verdict": "apply" | "caution" | "skip",
  "summary": "1-2 sentence overall assessment",
  "clientInsights": "2-3 sentences about the client based on their metrics",
  "jobInsights": "2-3 sentences about the job quality, scope clarity, and budget fairness",
  "tips": ["actionable tip 1", "actionable tip 2", "actionable tip 3"],
  "concerns": ["concern 1 if any"],
  "idealCandidate": "1 sentence describing who should apply"
}

Return ONLY valid JSON, no markdown fences or extra text.`;

    const userPrompt = `=== JOB POSTING ===
Title: ${jobData.title || 'Not specified'}
Description: ${(jobData.description || '').slice(0, 2000)}
Skills: ${jobData.skills?.join(', ') || 'Not specified'}
Budget: ${jobData.budget || 'Not specified'}
Experience Level: ${jobData.experienceLevel || 'Not specified'}
Proposals: ${jobData.proposalCount ?? 'Unknown'}
Project Length: ${jobData.projectLength || 'Not specified'}

=== CLIENT INFO ===
${clientSummary || 'No client info available'}

=== LOCAL ANALYSIS (rule-based) ===
Client Score: ${localAnalysis?.score?.score ?? 'N/A'}/100 (${localAnalysis?.score?.level ?? 'N/A'})
Red Flags: ${localAnalysis?.redFlags?.map(f => f.title).join(', ') || 'None'}
Green Flags: ${localAnalysis?.greenFlags?.map(f => f.title).join(', ') || 'None'}
Win Probability: ${localAnalysis?.winProbability?.percentage ?? 'N/A'}% (${localAnalysis?.winProbability?.level ?? 'N/A'})

Provide your AI analysis as JSON.`;

    const api = new ClaudeAPI(settings.apiKey, settings.model);
    const responseText = await api.sendMessage(systemPrompt, userPrompt, 800, 'claude-haiku-4-5-20251001');
    rateLimiter.recordRequest();

    // Parse JSON response
    let aiAnalysis;
    try {
      const cleaned = responseText.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
      aiAnalysis = JSON.parse(cleaned);
    } catch {
      aiAnalysis = {
        verdict: 'caution',
        summary: responseText.slice(0, 300),
        clientInsights: '',
        jobInsights: '',
        tips: [],
        concerns: [],
        idealCandidate: ''
      };
    }

    return { success: true, aiAnalysis };
  } catch (error) {
    console.error('Error analyzing client:', error);
    return { success: false, error: error.message };
  }
}

// Open side panel
async function handleOpenSidePanel(tabId) {
  try {
    if (!tabId) {
      throw new Error('No tab ID provided');
    }
    await chrome.sidePanel.open({ tabId });
    return { success: true };
  } catch (error) {
    console.error('Error opening side panel:', error);
    return { success: false, error: error.message };
  }
}

// Extension installation handler
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    console.log('ProposalPilot installed! Welcome!');
    console.log('Click the extension icon to get started.');

    // Initialize default settings
    const settings = await Storage.getSettings();
    if (!settings.apiKey) {
      console.log('Please add your Anthropic API key in Settings tab.');
    }
  } else if (details.reason === 'update') {
    console.log('ProposalPilot updated to version', chrome.runtime.getManifest().version);
  }
});

console.log('ProposalPilot background service worker loaded');
