// Claude API wrapper

export class ClaudeAPI {
  constructor(apiKey, model = 'claude-sonnet-4-20250514') {
    this.apiKey = apiKey;
    this.model = model;
    this.baseURL = 'https://api.anthropic.com/v1/messages';
  }

  async generateProposal(systemPrompt, userPrompt) {
    return this.sendMessage(systemPrompt, userPrompt, 1024);
  }

  async sendMessage(systemPrompt, userPrompt, maxTokens = 1024, modelOverride = null) {
    if (!this.apiKey) {
      throw new Error('API key is required. Please set it in Settings.');
    }

    try {
      const response = await fetch(this.baseURL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: modelOverride || this.model,
          max_tokens: maxTokens,
          system: systemPrompt,
          messages: [
            {
              role: 'user',
              content: userPrompt
            }
          ]
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || `API request failed: ${response.status}`);
      }

      const data = await response.json();
      return data.content[0].text;
    } catch (error) {
      console.error('Claude API error:', error);
      throw error;
    }
  }
}

// Rate limiter to prevent API abuse
export class RateLimiter {
  constructor(maxRequests = 10, timeWindow = 60000) { // 10 requests per minute
    this.maxRequests = maxRequests;
    this.timeWindow = timeWindow;
    this.requests = [];
  }

  canMakeRequest() {
    const now = Date.now();
    this.requests = this.requests.filter(time => now - time < this.timeWindow);
    return this.requests.length < this.maxRequests;
  }

  recordRequest() {
    this.requests.push(Date.now());
  }

  getTimeUntilNextRequest() {
    if (this.canMakeRequest()) return 0;
    const now = Date.now();
    const oldestRequest = Math.min(...this.requests);
    return this.timeWindow - (now - oldestRequest);
  }
}
