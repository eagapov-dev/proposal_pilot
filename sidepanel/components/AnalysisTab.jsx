import React, { useState, useEffect, useMemo } from 'react';
import {
  calculateClientScore,
  detectRedFlags,
  detectGreenFlags,
  calculateWinProbability,
  getRecommendation
} from '../../utils/clientAnalysis.js';
import { Storage } from '../../utils/storage.js';

export default function AnalysisTab() {
  const [jobData, setJobData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [aiInsights, setAiInsights] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);

  const fetchJobData = async () => {
    // First try storage
    const data = await chrome.storage.local.get(['currentJobData', 'user_profile']);
    if (data.user_profile) setProfile(data.user_profile);

    if (data.currentJobData) {
      setJobData(data.currentJobData);
      loadCachedAiAnalysis(data.currentJobData.url);
    } else {
      // Fallback: ask content script to parse the active tab
      await requestFreshParse();
    }
  };

  const requestFreshParse = async () => {
    setLoading(true);
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id && tab.url?.includes('upwork.com')) {
        const response = await chrome.tabs.sendMessage(tab.id, { type: 'PARSE_JOB' });
        if (response?.success && response.jobData) {
          setJobData(response.jobData);
          chrome.storage.local.set({ currentJobData: response.jobData });
        }
      }
    } catch (err) {
      console.log('Could not fetch job data from active tab:', err);
    } finally {
      setLoading(false);
    }
  };

  const requestAiAnalysis = async (currentAnalysis) => {
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'ANALYZE_CLIENT',
        data: { jobData, localAnalysis: currentAnalysis }
      });
      if (response.error) {
        setAiError(response.error);
      } else if (response.aiAnalysis) {
        setAiInsights(response.aiAnalysis);
        // Save to storage for persistence
        Storage.saveAiAnalysis(jobData.url, jobData.title, response.aiAnalysis, currentAnalysis);
      }
    } catch (err) {
      setAiError(err.message || 'Failed to get AI analysis');
    } finally {
      setAiLoading(false);
    }
  };

  // Load cached AI analysis when job data changes
  const loadCachedAiAnalysis = async (url) => {
    const cached = await Storage.getAiAnalysis(url);
    if (cached) {
      setAiInsights(cached.aiAnalysis);
    }
  };

  useEffect(() => {
    fetchJobData();

    const onChanged = (changes) => {
      if (changes.currentJobData?.newValue) {
        setJobData(changes.currentJobData.newValue);
        setAiInsights(null);
        // Try to restore cached AI analysis for this job
        loadCachedAiAnalysis(changes.currentJobData.newValue.url);
      }
      if (changes.user_profile?.newValue) setProfile(changes.user_profile.newValue);
    };
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, []);

  const analysis = useMemo(() => {
    if (!jobData) return null;
    const clientInfo = jobData.clientInfo;
    const score = calculateClientScore(clientInfo);
    const redFlags = detectRedFlags(jobData, clientInfo);
    const greenFlags = detectGreenFlags(jobData, clientInfo);
    const winProbability = calculateWinProbability(jobData, clientInfo, profile);
    const recommendation = getRecommendation(score.score, redFlags, winProbability, jobData);
    return { score, redFlags, greenFlags, winProbability, recommendation };
  }, [jobData, profile]);

  if (!jobData) {
    return (
      <div className="p-4 space-y-3">
        <div className="card bg-yellow-50 border-yellow-200">
          <p className="text-sm text-yellow-800">
            {loading ? 'Parsing job page...' : 'Navigate to an Upwork job page to see the analysis.'}
          </p>
        </div>
        {!loading && (
          <button onClick={requestFreshParse} className="btn-secondary w-full text-sm">
            Refresh
          </button>
        )}
      </div>
    );
  }

  if (!analysis) return null;

  const { score, redFlags, greenFlags, winProbability, recommendation } = analysis;

  return (
    <div className="p-4 space-y-4">
      {/* Job Header + Refresh */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-800 truncate">{jobData.title}</p>
          <p className="text-xs text-gray-500 mt-0.5">{jobData.budget || 'No budget'} &middot; {jobData.experienceLevel || 'Any level'}</p>
        </div>
        <button
          onClick={requestFreshParse}
          disabled={loading}
          className="text-xs text-purple-600 hover:text-purple-800 whitespace-nowrap flex-shrink-0"
          title="Re-parse current page"
        >
          {loading ? '...' : 'Refresh'}
        </button>
      </div>

      {/* Job Details Card */}
      <JobDetailsCard jobData={jobData} />

      {/* Recommendation Banner */}
      <RecommendationBanner recommendation={recommendation} />

      {/* Client Score Card */}
      <ClientScoreCard score={score} />

      {/* Red Flags */}
      <FlagsSection type="red" flags={redFlags} />

      {/* Green Flags */}
      <FlagsSection type="green" flags={greenFlags} />

      {/* Win Probability */}
      <WinProbabilityCard winProbability={winProbability} />

      {/* AI Insights */}
      <AiInsightsCard
        aiInsights={aiInsights}
        aiLoading={aiLoading}
        aiError={aiError}
        onRequest={() => requestAiAnalysis(analysis)}
      />
    </div>
  );
}

function RecommendationBanner({ recommendation }) {
  const styles = {
    apply: 'bg-green-50 border-green-300 text-green-800',
    caution: 'bg-yellow-50 border-yellow-300 text-yellow-800',
    skip: 'bg-red-50 border-red-300 text-red-800'
  };
  const labels = {
    apply: 'Apply',
    caution: 'Apply with caution',
    skip: 'Consider skipping'
  };
  const icons = {
    apply: '\u2705',
    caution: '\u26A0\uFE0F',
    skip: '\u274C'
  };

  return (
    <div className={`card border ${styles[recommendation.action]}`}>
      <div className="flex items-center gap-2 mb-1">
        <span className="text-lg">{icons[recommendation.action]}</span>
        <span className="font-bold text-base">{labels[recommendation.action]}</span>
      </div>
      <p className="text-sm">{recommendation.reason}</p>
    </div>
  );
}

function JobDetailsCard({ jobData }) {
  const details = [
    { label: 'Budget', value: jobData.budget, show: jobData.budget && jobData.budget !== 'Not specified' },
    { label: 'Project Type', value: jobData.projectType, show: !!jobData.projectType },
    { label: 'Experience', value: jobData.experienceLevel, show: jobData.experienceLevel && jobData.experienceLevel !== 'Not specified' },
    { label: 'Duration', value: jobData.projectLength, show: !!jobData.projectLength },
    { label: 'Commitment', value: jobData.timeCommitment, show: !!jobData.timeCommitment },
    { label: 'Posted', value: jobData.postedTime, show: !!jobData.postedTime },
    { label: 'Client last seen', value: jobData.lastViewedByClient, show: !!jobData.lastViewedByClient },
    { label: 'Proposals', value: jobData.proposalCount !== null ? `${jobData.proposalCount}+` : null, show: jobData.proposalCount !== null },
    { label: 'Connects', value: jobData.requiredConnects !== null ? `${jobData.requiredConnects} required` : null, show: jobData.requiredConnects !== null },
  ].filter(d => d.show);

  const pq = jobData.preferredQualifications;

  if (details.length === 0 && !pq) return null;

  return (
    <div className="card">
      <h3 className="font-semibold text-sm text-gray-700 mb-2">Job Details</h3>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
        {details.map(d => (
          <div key={d.label} className="flex flex-col">
            <span className="text-[10px] text-gray-400 uppercase tracking-wide">{d.label}</span>
            <span className="text-xs text-gray-800">{d.value}</span>
          </div>
        ))}
      </div>

      {jobData.jobActivity && (
        <div className="mt-2.5 pt-2 border-t border-gray-100">
          <span className="text-[10px] text-gray-400 uppercase tracking-wide">Activity on this job</span>
          <div className="grid grid-cols-3 gap-2 mt-1">
            {[
              { label: 'Hires', value: jobData.jobActivity.hires, warn: jobData.jobActivity.hires > 0 },
              { label: 'Interviewing', value: jobData.jobActivity.interviewing },
              { label: 'Invites', value: jobData.jobActivity.invitesSent },
            ].filter(d => d.value !== null && d.value !== undefined).map(d => (
              <div key={d.label} className="text-center">
                <span className={`text-lg font-bold ${d.warn ? 'text-red-600' : 'text-gray-800'}`}>{d.value}</span>
                <p className={`text-[10px] ${d.warn ? 'text-red-500' : 'text-gray-400'}`}>{d.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {jobData.skills?.length > 0 && (
        <div className="mt-2.5 pt-2 border-t border-gray-100">
          <span className="text-[10px] text-gray-400 uppercase tracking-wide">Skills</span>
          <div className="flex flex-wrap gap-1 mt-1">
            {jobData.skills.map(s => (
              <span key={s} className="text-[11px] bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded">{s}</span>
            ))}
          </div>
        </div>
      )}

      {pq && pq.items.length > 0 && (
        <div className="mt-2.5 pt-2 border-t border-gray-100">
          <span className="text-[10px] text-gray-400 uppercase tracking-wide">Preferred Qualifications</span>
          <div className="space-y-1 mt-1">
            {pq.items.map(item => (
              <div key={item.name} className="flex items-center gap-1.5 text-xs">
                <span>{item.meets === true ? '\u2705' : item.meets === false ? '\u274C' : '\u2796'}</span>
                <span className={item.meets === false ? 'text-red-700 font-medium' : 'text-gray-700'}>
                  {item.name}: {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {jobData.questions?.length > 0 && (
        <div className="mt-2.5 pt-2 border-t border-gray-100">
          <span className="text-[10px] text-gray-400 uppercase tracking-wide">Screening Questions ({jobData.questions.length})</span>
          <div className="space-y-1 mt-1">
            {jobData.questions.map((q, i) => (
              <p key={i} className="text-xs text-gray-600">{i + 1}. {q}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ClientScoreCard({ score }) {
  const gaugeColor = score.level === 'Good' ? '#22c55e' : score.level === 'Average' ? '#eab308' : '#ef4444';
  const angle = (score.score / 100) * 360;

  const breakdownLabels = {
    hireRate: 'Hire Rate',
    totalSpent: 'Spending',
    reviews: 'Reviews',
    paymentVerified: 'Payment',
    history: 'History'
  };

  return (
    <div className="card">
      <h3 className="font-semibold text-sm text-gray-700 mb-3">Client Score</h3>
      <div className="flex items-center gap-4 mb-4">
        {/* CSS Gauge */}
        <div
          className="relative flex-shrink-0"
          style={{
            width: 80,
            height: 80,
            borderRadius: '50%',
            background: `conic-gradient(${gaugeColor} ${angle}deg, #e5e7eb ${angle}deg)`
          }}
        >
          <div
            className="absolute inset-2 rounded-full bg-white flex items-center justify-center"
          >
            <span className="text-xl font-bold" style={{ color: gaugeColor }}>{score.score}</span>
          </div>
        </div>
        <div>
          <span
            className="text-sm font-semibold px-2 py-1 rounded"
            style={{
              backgroundColor: gaugeColor + '20',
              color: gaugeColor
            }}
          >
            {score.level}
          </span>
          <p className="text-xs text-gray-500 mt-1">out of 100</p>
        </div>
      </div>

      {/* Breakdown */}
      <div className="space-y-2">
        {Object.entries(score.breakdown).map(([key, value]) => (
          <div key={key} className="flex items-center gap-2">
            <span className="text-xs text-gray-600 w-16">{breakdownLabels[key] || key}</span>
            <div className="flex-1 bg-gray-100 rounded-full h-2">
              <div
                className="h-2 rounded-full transition-all"
                style={{
                  width: `${Math.round(value)}%`,
                  backgroundColor: value >= 70 ? '#22c55e' : value >= 40 ? '#eab308' : '#ef4444'
                }}
              />
            </div>
            <span className="text-xs text-gray-500 w-8 text-right">{Math.round(value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FlagsSection({ type, flags }) {
  const isRed = type === 'red';

  if (isRed && flags.length === 0) {
    return (
      <div className="card bg-green-50 border-green-200">
        <p className="text-sm text-green-700 flex items-center gap-2">
          <span>{'\u2705'}</span> No red flags detected
        </p>
      </div>
    );
  }

  if (!isRed && flags.length === 0) return null;

  const severityIcons = {
    high: <span className="inline-block w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />,
    medium: <span className="inline-block w-2 h-2 rounded-full bg-yellow-500 flex-shrink-0" />,
    low: <span className="inline-block w-2 h-2 rounded-full bg-gray-400 flex-shrink-0" />
  };

  return (
    <div className="card">
      <h3 className="font-semibold text-sm text-gray-700 mb-2">
        {isRed ? 'Red Flags' : 'Green Flags'}
      </h3>
      <div className="space-y-2">
        {flags.map((flag) => (
          <div key={flag.id} className="flex items-start gap-2">
            {isRed ? (
              severityIcons[flag.severity] || severityIcons.medium
            ) : (
              <span className="inline-block w-2 h-2 rounded-full bg-green-500 flex-shrink-0 mt-1" />
            )}
            <div>
              <p className="text-sm font-medium text-gray-800">{flag.title}</p>
              <p className="text-xs text-gray-500">{flag.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function WinProbabilityCard({ winProbability }) {
  const levelColors = {
    'High': '#22c55e',
    'Medium': '#eab308',
    'Low': '#f97316',
    'Long shot': '#ef4444'
  };
  const color = levelColors[winProbability.level] || '#6b7280';

  return (
    <div className="card">
      <h3 className="font-semibold text-sm text-gray-700 mb-3">Win Probability</h3>
      <div className="flex items-center gap-3 mb-3">
        <span className="text-2xl font-bold" style={{ color }}>{winProbability.percentage}%</span>
        <span
          className="text-xs font-semibold px-2 py-1 rounded"
          style={{ backgroundColor: color + '20', color }}
        >
          {winProbability.level}
        </span>
      </div>

      {winProbability.factors.length > 0 && (
        <div className="space-y-2">
          {winProbability.factors.map((factor) => (
            <div key={factor.name} className="flex items-center gap-2">
              <span className="text-xs text-gray-600 w-24">{factor.name}</span>
              <div className="flex-1 bg-gray-100 rounded-full h-2">
                <div
                  className="h-2 rounded-full transition-all"
                  style={{
                    width: `${factor.score}%`,
                    backgroundColor: factor.score >= 70 ? '#22c55e' : factor.score >= 40 ? '#eab308' : '#ef4444'
                  }}
                />
              </div>
              <span className="text-xs text-gray-500 w-8 text-right">{factor.score}</span>
            </div>
          ))}
        </div>
      )}

      {winProbability.factors.length === 0 && (
        <p className="text-xs text-gray-500">Complete your profile in Settings to get detailed win probability analysis.</p>
      )}
    </div>
  );
}

function AiInsightsCard({ aiInsights, aiLoading, aiError, onRequest }) {
  if (!aiInsights && !aiLoading && !aiError) {
    return (
      <div className="card">
        <h3 className="font-semibold text-sm text-gray-700 mb-2">AI Insights</h3>
        <p className="text-xs text-gray-500 mb-3">Get a deeper analysis of this client and job using AI.</p>
        <button onClick={onRequest} className="btn-primary w-full text-sm flex items-center justify-center gap-2">
          <span>{'\u2728'}</span> Analyze with AI
        </button>
      </div>
    );
  }

  if (aiLoading) {
    return (
      <div className="card">
        <h3 className="font-semibold text-sm text-gray-700 mb-2">AI Insights</h3>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <div className="spinner" />
          Analyzing...
        </div>
      </div>
    );
  }

  if (aiError) {
    return (
      <div className="card">
        <h3 className="font-semibold text-sm text-gray-700 mb-2">AI Insights</h3>
        <p className="text-sm text-red-600 mb-2">{aiError}</p>
        <button onClick={onRequest} className="btn-secondary w-full text-sm">Retry</button>
      </div>
    );
  }

  const verdictStyles = {
    apply: 'bg-green-100 text-green-800',
    caution: 'bg-yellow-100 text-yellow-800',
    skip: 'bg-red-100 text-red-800'
  };

  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm text-gray-700">AI Insights</h3>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded ${verdictStyles[aiInsights.verdict] || 'bg-gray-100 text-gray-700'}`}>
          {aiInsights.verdict?.toUpperCase()}
        </span>
      </div>

      {aiInsights.summary && (
        <p className="text-sm text-gray-800">{aiInsights.summary}</p>
      )}

      {aiInsights.clientInsights && (
        <div>
          <p className="text-xs font-semibold text-gray-600 mb-1">Client</p>
          <p className="text-xs text-gray-700">{aiInsights.clientInsights}</p>
        </div>
      )}

      {aiInsights.jobInsights && (
        <div>
          <p className="text-xs font-semibold text-gray-600 mb-1">Job</p>
          <p className="text-xs text-gray-700">{aiInsights.jobInsights}</p>
        </div>
      )}

      {aiInsights.tips?.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-600 mb-1">Tips for your proposal</p>
          <ul className="space-y-1">
            {aiInsights.tips.map((tip, i) => (
              <li key={i} className="text-xs text-gray-700 flex items-start gap-1.5">
                <span className="text-green-500 flex-shrink-0 mt-0.5">{'\u2192'}</span>
                {tip}
              </li>
            ))}
          </ul>
        </div>
      )}

      {aiInsights.concerns?.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-600 mb-1">Concerns</p>
          <ul className="space-y-1">
            {aiInsights.concerns.map((c, i) => (
              <li key={i} className="text-xs text-red-700 flex items-start gap-1.5">
                <span className="flex-shrink-0 mt-0.5">{'\u26A0'}</span>
                {c}
              </li>
            ))}
          </ul>
        </div>
      )}

      {aiInsights.idealCandidate && (
        <div>
          <p className="text-xs font-semibold text-gray-600 mb-1">Ideal candidate</p>
          <p className="text-xs text-gray-700">{aiInsights.idealCandidate}</p>
        </div>
      )}

      <button onClick={onRequest} className="btn-secondary w-full text-xs">Re-analyze</button>
    </div>
  );
}
