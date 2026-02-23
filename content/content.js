// Content script for Upwork pages
// Parses job data and injects UI

import { UpworkParser } from '../utils/parser.js';

const parser = new UpworkParser();
let injectedButton = null;

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

function init() {
  if (!parser.isJobPage()) {
    console.log('Not a job page, skipping ProposalPilot injection');
    return;
  }

  console.log('ProposalPilot: Initializing on Upwork job page');

  setupMessageListener();

  if (parser.isSearchPage()) {
    // On search/feed pages: don't parse immediately — wait for job selection
    console.log('ProposalPilot: Search page detected, waiting for job selection');
    observePageChanges();
  } else {
    // On direct job pages: parse after page loads
    setTimeout(() => {
      parseAndStoreJobData();
      injectGenerateButton();
    }, 1500);
    observePageChanges();
  }
}

// Parse job data and store for sidepanel
function parseAndStoreJobData() {
  try {
    // On search pages without an open job panel — clear data
    if (parser.isSearchPage() && !parser.findJobDetailPanel()) {
      chrome.storage.local.remove('currentJobData');
      console.log('ProposalPilot: No job selected, cleared data');
      return;
    }

    const jobData = parser.parseJobPosting();
    if (!jobData || jobData.error) {
      return;
    }
    chrome.storage.local.set({ currentJobData: jobData });
    console.log('ProposalPilot: Job data auto-saved');
  } catch (err) {
    console.error('ProposalPilot: Failed to auto-parse job data', err);
  }
}

// Inject "Generate Proposal" button
function injectGenerateButton() {
  if (injectedButton) {
    console.log('Button already injected');
    return;
  }

  // Create button
  const button = document.createElement('button');
  button.id = 'proposal-pilot-btn';
  button.type = 'button';
  button.className = 'proposal-pilot-generate-btn';
  button.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 1L10.5 6L16 7L12 11L13 16L8 13.5L3 16L4 11L0 7L5.5 6L8 1Z" fill="currentColor"/>
    </svg>
    Generate with AI
  `;

  button.addEventListener('click', handleGenerateClick);

  // Strategy 1: Insert near proposal textarea (on apply pages)
  const textarea = parser.findProposalTextarea();
  if (textarea) {
    const container = textarea.parentElement;
    if (container) {
      const wrapper = document.createElement('div');
      wrapper.className = 'proposal-pilot-button-wrapper';
      wrapper.appendChild(button);
      container.insertBefore(wrapper, textarea);
      injectedButton = button;
      console.log('ProposalPilot button injected near textarea');
      return;
    }
  }

  // Strategy 2: Insert near job title (on job details pages)
  const h1 = document.querySelector('h1');
  if (h1) {
    const wrapper = document.createElement('div');
    wrapper.className = 'proposal-pilot-button-wrapper';
    wrapper.style.marginTop = '12px';
    wrapper.style.marginBottom = '12px';
    wrapper.appendChild(button);
    h1.parentElement.insertBefore(wrapper, h1.nextSibling);
    injectedButton = button;
    console.log('ProposalPilot button injected near job title');
    return;
  }

  // Retry if nothing found yet
  console.log('No injection point found, will retry...');
  setTimeout(injectGenerateButton, 2000);
}

// Handle generate button click
async function handleGenerateClick(e) {
  e.preventDefault();
  e.stopPropagation();

  const button = e.currentTarget;
  button.disabled = true;
  button.textContent = 'Parsing job...';

  try {
    // Parse job data
    const jobData = parser.parseJobPosting();

    if (jobData.error) {
      showNotification('error', jobData.error);
      return;
    }

    // Store job data for side panel
    await chrome.storage.local.set({ currentJobData: jobData });

    // Open side panel
    const response = await chrome.runtime.sendMessage({
      type: 'OPEN_SIDEPANEL'
    });

    if (response.error) {
      showNotification('error', 'Could not open side panel: ' + response.error);
    }

  } catch (error) {
    console.error('Error:', error);
    showNotification('error', 'Failed to parse job: ' + error.message);
  } finally {
    button.disabled = false;
    button.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M8 1L10.5 6L16 7L12 11L13 16L8 13.5L3 16L4 11L0 7L5.5 6L8 1Z" fill="currentColor"/>
      </svg>
      Generate with AI
    `;
  }
}

// Listen for messages from side panel
function setupMessageListener() {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'INSERT_PROPOSAL') {
      const textarea = parser.findProposalTextarea();
      if (textarea) {
        textarea.value = message.text;
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
        showNotification('success', 'Proposal inserted!');
        sendResponse({ success: true });
      } else {
        showNotification('error', 'Could not find proposal field');
        sendResponse({ success: false, error: 'Textarea not found' });
      }
    }

    if (message.type === 'PARSE_JOB') {
      try {
        if (parser.isSearchPage() && !parser.findJobDetailPanel()) {
          sendResponse({ success: false, error: 'No job selected' });
        } else {
          const jobData = parser.parseJobPosting();
          sendResponse({ success: true, jobData });
        }
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
    }

    return true;
  });
}

// Show notification
function showNotification(type, message) {
  const notification = document.createElement('div');
  notification.className = `proposal-pilot-notification proposal-pilot-notification-${type}`;
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.classList.add('show');
  }, 100);

  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// Observe page changes for SPA navigation
function observePageChanges() {
  let lastUrl = location.href;
  let lastJobTitle = '';
  let debounceTimer = null;

  const observer = new MutationObserver(() => {
    const currentUrl = location.href;

    // URL changed — full navigation
    if (currentUrl !== lastUrl) {
      lastUrl = currentUrl;
      injectedButton = null;
      lastJobTitle = '';
      setTimeout(() => {
        if (parser.isJobPage()) {
          parseAndStoreJobData();
          injectGenerateButton();
        }
      }, 1500);
      return;
    }

    // On search/feed pages: detect right panel content change (different job selected)
    if (parser.isSearchPage()) {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const panel = parser.findJobDetailPanel();
        if (!panel) {
          // Panel closed — clear data
          if (lastJobTitle) {
            lastJobTitle = '';
            chrome.storage.local.remove('currentJobData');
            console.log('ProposalPilot: Job panel closed, cleared data');
          }
          return;
        }
        // Check if the job title changed (different job selected)
        const headings = panel.querySelectorAll('h1, h2, h3, [role="heading"]');
        let currentTitle = '';
        for (const h of headings) {
          const t = h.textContent?.trim();
          if (t && t.length > 5 && t.length < 200) { currentTitle = t; break; }
        }
        if (currentTitle && currentTitle !== lastJobTitle) {
          lastJobTitle = currentTitle;
          console.log('ProposalPilot: Job changed in panel →', currentTitle);
          parseAndStoreJobData();
        }
      }, 800);
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

console.log('ProposalPilot content script loaded');
