// Client & Job Analysis — pure functions, no side effects

// Linear interpolation helper
function lerp(value, minIn, maxIn, minOut = 0, maxOut = 100) {
  if (value <= minIn) return minOut;
  if (value >= maxIn) return maxOut;
  return minOut + ((value - minIn) / (maxIn - minIn)) * (maxOut - minOut);
}

/**
 * Calculate client score (0-100) with breakdown
 */
export function calculateClientScore(clientInfo) {
  if (!clientInfo || typeof clientInfo === 'string') {
    return { score: 50, breakdown: {}, level: 'Average' };
  }

  const breakdown = {};

  // Hire Rate (25%) — 0%=0, 30%=50, 60%+=100
  if (clientInfo.hireRate !== null && clientInfo.hireRate !== undefined) {
    breakdown.hireRate = lerp(clientInfo.hireRate, 0, 60);
  } else {
    breakdown.hireRate = 30; // unknown = slightly below average
  }

  // Total Spent (25%) — $0=0, $1K=30, $10K=70, $100K+=100
  if (clientInfo.totalSpent !== null && clientInfo.totalSpent !== undefined) {
    if (clientInfo.totalSpent === 0) breakdown.totalSpent = 0;
    else if (clientInfo.totalSpent <= 1000) breakdown.totalSpent = lerp(clientInfo.totalSpent, 0, 1000, 0, 30);
    else if (clientInfo.totalSpent <= 10000) breakdown.totalSpent = lerp(clientInfo.totalSpent, 1000, 10000, 30, 70);
    else breakdown.totalSpent = lerp(clientInfo.totalSpent, 10000, 100000, 70, 100);
  } else {
    breakdown.totalSpent = 30;
  }

  // Reviews/Rating (20%) — no reviews=20, rating*20 capped at 100
  if (clientInfo.rating !== null && clientInfo.rating !== undefined) {
    breakdown.reviews = Math.min(clientInfo.rating * 20, 100);
  } else {
    breakdown.reviews = 20;
  }

  // Payment Verified (15%)
  breakdown.paymentVerified = clientInfo.paymentVerified ? 100 : 0;

  // Account Age / Jobs Posted as proxy (15%) — 0=0, 5=50, 20+=100
  if (clientInfo.jobsPosted !== null && clientInfo.jobsPosted !== undefined) {
    breakdown.history = lerp(clientInfo.jobsPosted, 0, 20);
  } else {
    breakdown.history = 30;
  }

  const score = Math.round(
    breakdown.hireRate * 0.25 +
    breakdown.totalSpent * 0.25 +
    breakdown.reviews * 0.20 +
    breakdown.paymentVerified * 0.15 +
    breakdown.history * 0.15
  );

  let level;
  if (score >= 70) level = 'Good';
  else if (score >= 40) level = 'Average';
  else level = 'Risky';

  return { score, breakdown, level };
}

/**
 * Detect red flags from job data and client info
 */
export function detectRedFlags(jobData, clientInfo) {
  const flags = [];
  const ci = (typeof clientInfo === 'string') ? {} : (clientInfo || {});
  const desc = (jobData?.description || '').toLowerCase();
  const budget = jobData?.budget || '';

  // 1. New account with no history
  if (ci.totalSpent === 0 && (ci.jobsPosted === 0 || ci.jobsPosted === null)) {
    flags.push({
      id: 'no_history',
      severity: 'high',
      title: 'No spending history',
      description: 'Client has $0 spent and no previous hires. New or inactive account.'
    });
  }

  // 2. Low hire rate
  if (ci.hireRate !== null && ci.hireRate !== undefined && ci.hireRate < 10) {
    flags.push({
      id: 'low_hire_rate',
      severity: 'high',
      title: 'Very low hire rate',
      description: `Only ${ci.hireRate}% hire rate — client browses but rarely hires.`
    });
  }

  // 3. Payment unverified
  if (ci.paymentVerified === false) {
    flags.push({
      id: 'payment_unverified',
      severity: 'high',
      title: 'Payment not verified',
      description: 'No verified payment method. Higher risk of non-payment.'
    });
  }

  // 4. Job already has hires — position likely filled
  const activity = jobData?.jobActivity;
  if (activity?.hires !== null && activity?.hires > 0) {
    flags.push({
      id: 'already_hired',
      severity: 'high',
      title: 'Client already hired',
      description: `${activity.hires} hire(s) already made. Position is likely filled — don't waste connects.`
    });
  }

  // 4b. Client is interviewing candidates
  if (activity?.interviewing !== null && activity?.interviewing > 0) {
    flags.push({
      id: 'interviewing',
      severity: 'medium',
      title: 'Client is interviewing',
      description: `${activity.interviewing} candidate(s) being interviewed. Client may be close to hiring.`
    });
  }

  // 5. Unpaid test task
  const unpaidPatterns = ['free trial', 'test task unpaid', 'prove yourself', 'unpaid test', 'free sample', 'unpaid trial'];
  if (unpaidPatterns.some(p => desc.includes(p))) {
    flags.push({
      id: 'unpaid_test',
      severity: 'high',
      title: 'Unpaid test task mentioned',
      description: 'Job mentions unpaid test work. This violates Upwork ToS.'
    });
  }

  // 5. Work outside Upwork
  const outsidePatterns = ['outside upwork', 'direct contact', 'telegram', 'whatsapp', 'off platform'];
  if (outsidePatterns.some(p => desc.includes(p))) {
    flags.push({
      id: 'outside_upwork',
      severity: 'high',
      title: 'Work outside Upwork suggested',
      description: 'Job mentions working outside Upwork. Violates ToS and removes payment protection.'
    });
  }

  // 6. Unrealistic budget
  const budgetNum = parseBudgetMin(budget);
  if (budgetNum !== null) {
    if (budget.toLowerCase().includes('fixed') && budgetNum < 50) {
      flags.push({
        id: 'low_budget',
        severity: 'medium',
        title: 'Very low fixed budget',
        description: `Budget under $50 (${budget}). May not be worth the effort.`
      });
    } else if (budget.toLowerCase().includes('hourly') && budgetNum < 5) {
      flags.push({
        id: 'low_hourly',
        severity: 'medium',
        title: 'Very low hourly rate',
        description: `Hourly rate under $5 (${budget}). Well below market rates.`
      });
    }
  }

  // 7. Vague description
  if (jobData?.description && jobData.description.length < 200 && jobData.description !== 'Description not found') {
    flags.push({
      id: 'vague_description',
      severity: 'medium',
      title: 'Vague job description',
      description: 'Description is very short. Client may not have clear requirements.'
    });
  }

  // 8. Stale job posting
  const postedHours = parseHoursAgo(jobData?.postedTime);
  if (postedHours !== null && postedHours > 72) {
    flags.push({
      id: 'stale_job',
      severity: 'medium',
      title: 'Old job posting',
      description: `Posted ${jobData.postedTime}. Client may have already found candidates.`
    });
  }

  // 9. Client inactive — graduated severity
  const lastViewedHours = parseHoursAgo(jobData?.lastViewedByClient);
  if (lastViewedHours !== null && lastViewedHours > 24) {
    const severity = lastViewedHours > 72 ? 'high' : 'medium';
    const penalty = Math.min(30, Math.round(lerp(lastViewedHours, 24, 168, 5, 30)));
    flags.push({
      id: 'client_inactive',
      severity,
      title: 'Client not recently active',
      description: `Last viewed ${jobData.lastViewedByClient}. -${penalty} points to win probability.`
    });
  }

  // 10. High connects cost
  if (jobData?.requiredConnects !== null && jobData?.requiredConnects !== undefined && jobData.requiredConnects >= 16) {
    flags.push({
      id: 'high_connects',
      severity: 'low',
      title: 'High connects cost',
      description: `Requires ${jobData.requiredConnects} connects. Consider if the opportunity justifies the cost.`
    });
  }

  // 11. Too many proposals
  if (jobData?.proposalCount !== null && jobData?.proposalCount !== undefined && jobData.proposalCount >= 50) {
    flags.push({
      id: 'too_many_proposals',
      severity: 'medium',
      title: 'High competition',
      description: `${jobData.proposalCount}+ proposals already submitted. Very competitive.`
    });
  }

  // 9. NDA with low budget
  if (desc.includes('nda') && budgetNum !== null && budget.toLowerCase().includes('fixed') && budgetNum < 100) {
    flags.push({
      id: 'nda_low_budget',
      severity: 'low',
      title: 'NDA required for low budget',
      description: 'Client requires NDA for a low-budget project. Unusual combination.'
    });
  }

  // 10. Full-time at low rate
  if ((desc.includes('full-time') || desc.includes('full time')) && budgetNum !== null && budget.toLowerCase().includes('hourly') && budgetNum < 10) {
    flags.push({
      id: 'fulltime_low_rate',
      severity: 'low',
      title: 'Full-time at low hourly rate',
      description: 'Client wants full-time commitment at under $10/hr.'
    });
  }

  // 11. Unmet preferred qualifications
  const pq = jobData?.preferredQualifications;
  if (pq && pq.unmetCount > 0) {
    const unmetItems = pq.items.filter(i => i.meets === false);
    for (const item of unmetItems) {
      flags.push({
        id: 'unmet_qualification_' + item.name.toLowerCase().replace(/\s+/g, '_'),
        severity: 'high',
        title: `Doesn't meet: ${item.name}`,
        description: `Required "${item.value}" — you don't meet this preferred qualification.`
      });
    }
  }

  return flags;
}

/**
 * Detect green flags
 */
export function detectGreenFlags(jobData, clientInfo) {
  const flags = [];
  const ci = (typeof clientInfo === 'string') ? {} : (clientInfo || {});

  if (ci.totalSpent !== null && ci.totalSpent !== undefined && ci.totalSpent > 10000) {
    flags.push({ id: 'high_spending', title: 'High spending client', description: `$${formatSpent(ci.totalSpent)} total spent on Upwork.` });
  }

  if (ci.hireRate !== null && ci.hireRate !== undefined && ci.hireRate > 50) {
    flags.push({ id: 'great_hire_rate', title: 'Great hire rate', description: `${ci.hireRate}% hire rate — client frequently hires.` });
  }

  if (ci.paymentVerified) {
    flags.push({ id: 'payment_verified', title: 'Payment verified', description: 'Client has a verified payment method.' });
  }

  if (ci.rating !== null && ci.rating !== undefined && ci.rating > 4.5) {
    flags.push({ id: 'good_rating', title: 'Excellent rating', description: `${ci.rating}/5 star rating from freelancers.` });
  }

  if (jobData?.description && jobData.description.length > 500) {
    flags.push({ id: 'detailed_description', title: 'Detailed description', description: 'Job has a thorough, detailed description.' });
  }

  if (jobData?.proposalCount !== null && jobData?.proposalCount !== undefined && jobData.proposalCount < 10) {
    flags.push({ id: 'low_competition', title: 'Low competition', description: `Only ${jobData.proposalCount} proposals so far.` });
  }

  // Recently posted job
  const postedHours = parseHoursAgo(jobData?.postedTime);
  if (postedHours !== null && postedHours < 3) {
    flags.push({ id: 'fresh_job', title: 'Fresh job posting', description: `Posted ${jobData.postedTime} — early applicants have an advantage.` });
  }

  // Client recently active
  const lastViewedHours = parseHoursAgo(jobData?.lastViewedByClient);
  if (lastViewedHours !== null && lastViewedHours < 1) {
    flags.push({ id: 'client_active', title: 'Client recently active', description: `Last viewed ${jobData.lastViewedByClient} — client is actively reviewing.` });
  }

  return flags;
}

/**
 * Calculate win probability
 */
export function calculateWinProbability(jobData, clientInfo, profile) {
  const factors = [];
  let totalScore = 0;
  let totalWeight = 0;

  // Skills match (weight: 30)
  if (jobData?.skills?.length > 0 && profile?.skills?.length > 0) {
    const jobSkillsLower = jobData.skills.map(s => s.toLowerCase());
    const profileSkillsLower = profile.skills.map(s => s.toLowerCase());
    const matches = jobSkillsLower.filter(s => profileSkillsLower.some(ps => ps.includes(s) || s.includes(ps)));
    const matchRatio = matches.length / jobData.skills.length;
    const score = Math.round(matchRatio * 100);
    factors.push({ name: 'Skills match', score, detail: `${matches.length}/${jobData.skills.length} skills match` });
    totalScore += score * 30;
    totalWeight += 30;
  }

  // Rate match (weight: 20)
  if (profile?.hourlyRate && jobData?.budget) {
    const budgetMin = parseBudgetMin(jobData.budget);
    const budgetMax = parseBudgetMax(jobData.budget);
    if (budgetMin !== null) {
      let score;
      if (budgetMax !== null && profile.hourlyRate >= budgetMin && profile.hourlyRate <= budgetMax) {
        score = 100;
      } else if (budgetMax !== null && profile.hourlyRate < budgetMin) {
        score = 80; // under budget is okay
      } else if (budgetMax !== null && profile.hourlyRate > budgetMax) {
        score = Math.max(0, 100 - (profile.hourlyRate - budgetMax) / budgetMax * 100);
      } else {
        score = 50;
      }
      score = Math.round(Math.max(0, Math.min(100, score)));
      factors.push({ name: 'Rate match', score, detail: `Your rate: $${profile.hourlyRate}/hr vs ${jobData.budget}` });
      totalScore += score * 20;
      totalWeight += 20;
    }
  }

  // Experience level match (weight: 25)
  if (jobData?.experienceLevel && jobData.experienceLevel !== 'Not specified' && profile?.yearsOfExperience) {
    const years = parseInt(profile.yearsOfExperience);
    const level = jobData.experienceLevel.toLowerCase();
    let score;
    if (level === 'entry level') score = years >= 1 ? 100 : 60;
    else if (level === 'intermediate') score = years >= 3 ? 100 : (years >= 1 ? 60 : 30);
    else score = years >= 5 ? 100 : (years >= 3 ? 60 : 20); // expert
    factors.push({ name: 'Experience match', score, detail: `${jobData.experienceLevel} — you have ${years}+ years` });
    totalScore += score * 25;
    totalWeight += 25;
  }

  // Preferred qualifications match (weight: 30) — strong impact
  const pq = jobData?.preferredQualifications;
  if (pq && pq.totalCount > 0 && pq.items.some(i => i.meets !== null)) {
    const score = Math.round((pq.metCount / pq.totalCount) * 100);
    const unmetNames = pq.items.filter(i => i.meets === false).map(i => i.name);
    const detail = pq.unmetCount > 0
      ? `${pq.metCount}/${pq.totalCount} met. Missing: ${unmetNames.join(', ')}`
      : `${pq.metCount}/${pq.totalCount} qualifications met`;
    factors.push({ name: 'Qualifications match', score, detail });
    totalScore += score * 30;
    totalWeight += 30;
  }

  // Job already filled (weight: 40) — strongest negative signal
  const activity = jobData?.jobActivity;
  if (activity?.hires !== null && activity?.hires !== undefined) {
    const score = activity.hires > 0 ? 0 : 100;
    const detail = activity.hires > 0
      ? `${activity.hires} hire(s) made — position likely filled`
      : 'No hires yet — position still open';
    factors.push({ name: 'Position open', score, detail });
    totalScore += score * 40;
    totalWeight += 40;
  }

  // Competition (weight: 25)
  if (jobData?.proposalCount !== null && jobData?.proposalCount !== undefined) {
    const score = Math.round(lerp(jobData.proposalCount, 0, 50, 100, 0));
    factors.push({ name: 'Competition', score, detail: `${jobData.proposalCount} proposals submitted` });
    totalScore += score * 25;
    totalWeight += 25;
  }

  // Job freshness (weight: 15) — newer = better chance
  const postedHours = parseHoursAgo(jobData?.postedTime);
  if (postedHours !== null) {
    const score = Math.round(lerp(postedHours, 0, 72, 100, 0));
    factors.push({ name: 'Job freshness', score, detail: `Posted ${jobData.postedTime}` });
    totalScore += score * 15;
    totalWeight += 15;
  }

  // Client activity (weight: 20) — recent views = actively reviewing, scale 0-24h
  const lastViewedHours = parseHoursAgo(jobData?.lastViewedByClient);
  if (lastViewedHours !== null) {
    const score = Math.round(Math.max(0, lerp(lastViewedHours, 0, 24, 100, 0)));
    factors.push({ name: 'Client activity', score, detail: `Last viewed ${jobData.lastViewedByClient}` });
    totalScore += score * 20;
    totalWeight += 20;
  }

  const percentage = totalWeight > 0 ? Math.round(totalScore / totalWeight) : 30;

  let level;
  if (percentage > 60) level = 'High';
  else if (percentage > 30) level = 'Medium';
  else if (percentage > 10) level = 'Low';
  else level = 'Long shot';

  return { level, percentage, factors };
}

/**
 * Get recommendation: apply / caution / skip
 */
export function getRecommendation(score, redFlags, winProbability, jobData) {
  // Instant skip: position already filled
  const alreadyHired = (redFlags || []).find(f => f.id === 'already_hired');
  if (alreadyHired) {
    return { action: 'skip', reason: 'Position already filled — client has made hire(s). Don\'t waste connects.' };
  }

  const highFlags = (redFlags || []).filter(f => f.severity === 'high');
  const mediumFlags = (redFlags || []).filter(f => f.severity === 'medium');
  const winPct = winProbability?.percentage ?? 30;

  if (score < 40 || highFlags.length >= 2 || winPct < 10) {
    const reasons = [];
    if (score < 40) reasons.push('low client score');
    if (highFlags.length >= 2) reasons.push(`${highFlags.length} serious red flags`);
    if (winPct < 10) reasons.push('very low win probability');
    return { action: 'skip', reason: 'Consider skipping: ' + reasons.join(', ') + '.' };
  }

  if (mediumFlags.length > 0 || highFlags.length === 1 || (score >= 40 && score < 60)) {
    const reasons = [];
    if (highFlags.length === 1) reasons.push(highFlags[0].title.toLowerCase());
    if (mediumFlags.length > 0) reasons.push(`${mediumFlags.length} concern(s) found`);
    if (score < 60) reasons.push('average client score');
    return { action: 'caution', reason: 'Apply with caution: ' + reasons.join(', ') + '.' };
  }

  return { action: 'apply', reason: 'Good opportunity — strong client profile and reasonable competition.' };
}

// Helpers

function parseBudgetMin(budget) {
  if (!budget) return null;
  const match = budget.match(/\$([\d,]+(?:\.\d{2})?)/);
  return match ? parseFloat(match[1].replace(/,/g, '')) : null;
}

function parseBudgetMax(budget) {
  if (!budget) return null;
  const matches = [...budget.matchAll(/\$([\d,]+(?:\.\d{2})?)/g)];
  if (matches.length >= 2) return parseFloat(matches[1][1].replace(/,/g, ''));
  return null;
}

function formatSpent(amount) {
  if (amount >= 1000000) return `${(amount / 1000000).toFixed(1)}M`;
  if (amount >= 1000) return `${(amount / 1000).toFixed(0)}K`;
  return amount.toString();
}

/**
 * Parse "X hours ago", "X minutes ago", "X days ago" into hours (number).
 * Returns null if unparseable.
 */
function parseHoursAgo(timeStr) {
  if (!timeStr) return null;
  const s = timeStr.toLowerCase().trim();
  const m = s.match(/(\d+)\s*(minute|hour|day|week|month)/);
  if (!m) return null;
  const n = parseInt(m[1]);
  const unit = m[2];
  if (unit === 'minute') return n / 60;
  if (unit === 'hour') return n;
  if (unit === 'day') return n * 24;
  if (unit === 'week') return n * 168;
  if (unit === 'month') return n * 720;
  return null;
}
