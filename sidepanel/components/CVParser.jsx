import React, { useState } from 'react';

export default function CVParser({ onParsed }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isPDF = file.type === 'application/pdf' || file.name.endsWith('.pdf');
    const isTxt = file.type === 'text/plain' || file.name.endsWith('.txt');
    const isDocx = file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || file.name.endsWith('.docx');

    if (!isPDF && !isTxt && !isDocx) {
      setError('Supported formats: PDF, DOCX, TXT');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Get settings for API key
      const result = await chrome.storage.local.get('settings');
      const settings = result.settings || {};

      if (!settings.apiKey) {
        throw new Error('Please add Anthropic API key first in Settings below');
      }

      let parsedData;

      if (isPDF) {
        // Send PDF directly to Claude API (native PDF support)
        const base64 = await readFileAsBase64(file);
        parsedData = await parseWithClaudePDF(base64, settings.apiKey, settings.model);
      } else {
        // Read as text for TXT/DOCX
        const text = await readFileAsText(file);
        if (!text || text.trim().length < 50) {
          throw new Error('CV is too short or empty');
        }
        parsedData = await parseWithClaude(text, settings.apiKey, settings.model);
      }

      // Call parent callback with parsed data
      onParsed(parsedData);

      setLoading(false);
    } catch (err) {
      console.error('CV parsing error:', err);
      setError(err.message || 'Failed to parse CV');
      setLoading(false);
    }
  };

  const readFileAsBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        // result is "data:application/pdf;base64,XXXX" — extract the base64 part
        const base64 = e.target.result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  };

  const readFileAsText = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  };

  const cvParsePrompt = `You are a CV/resume parser. Extract the following information and return ONLY valid JSON (no markdown, no code blocks):

{
  "name": "Full name",
  "skills": ["skill1", "skill2"],
  "experienceSummary": "2-3 sentences summarizing experience",
  "portfolioHighlights": "Brief description of 2-3 key projects or achievements",
  "yearsOfExperience": "Number of years (e.g., '5', '10+')",
  "hourlyRate": "Hourly rate if mentioned (just number, e.g., '50'), or empty string"
}`;

  const parseClaudeResponse = (jsonText) => {
    let jsonString;
    const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch) {
      jsonString = codeBlockMatch[1];
    } else {
      const objectMatch = jsonText.match(/\{[\s\S]*\}/);
      if (objectMatch) {
        jsonString = objectMatch[0];
      }
    }

    if (!jsonString) {
      throw new Error('Could not extract JSON from response');
    }

    const parsed = JSON.parse(jsonString);
    return {
      name: parsed.name || '',
      skills: Array.isArray(parsed.skills) ? parsed.skills : [],
      experienceSummary: parsed.experienceSummary || '',
      portfolioHighlights: parsed.portfolioHighlights || '',
      yearsOfExperience: parsed.yearsOfExperience || '',
      hourlyRate: parsed.hourlyRate || ''
    };
  };

  const parseWithClaudePDF = async (base64Data, apiKey, model = 'claude-sonnet-4-20250514') => {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: model,
        max_tokens: 1024,
        messages: [{
          role: 'user',
          content: [
            {
              type: 'document',
              source: {
                type: 'base64',
                media_type: 'application/pdf',
                data: base64Data
              }
            },
            {
              type: 'text',
              text: cvParsePrompt
            }
          ]
        }]
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'API request failed');
    }

    const data = await response.json();
    return parseClaudeResponse(data.content[0].text);
  };

  const parseWithClaude = async (cvText, apiKey, model = 'claude-sonnet-4-20250514') => {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: model,
        max_tokens: 1024,
        messages: [{
          role: 'user',
          content: `${cvParsePrompt}\n\nCV Content:\n${cvText}`
        }]
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'API request failed');
    }

    const data = await response.json();
    return parseClaudeResponse(data.content[0].text);
  };

  return (
    <div className="card bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-200">
      <h3 className="font-semibold text-purple-900 mb-2">🚀 Quick Setup: Upload CV</h3>
      <p className="text-sm text-purple-700 mb-3">
        Upload your CV/resume and we'll automatically fill your profile using AI
      </p>

      {!loading && !error && (
        <label className="block">
          <input
            type="file"
            accept=".pdf,.docx,.txt"
            onChange={handleFileUpload}
            className="block w-full text-sm text-gray-600
              file:mr-4 file:py-2 file:px-4
              file:rounded-lg file:border-0
              file:text-sm file:font-semibold
              file:bg-purple-600 file:text-white
              hover:file:bg-purple-700
              file:cursor-pointer cursor-pointer"
          />
          <p className="text-xs text-gray-500 mt-2">
            Supported: PDF, DOCX, TXT
          </p>
        </label>
      )}

      {loading && (
        <div className="flex items-center gap-2 text-purple-700">
          <div className="spinner" />
          <span className="text-sm">Parsing your CV with AI...</span>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded p-3 text-sm text-red-800">
          {error}
          <button
            onClick={() => setError(null)}
            className="ml-2 text-red-600 hover:underline"
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
