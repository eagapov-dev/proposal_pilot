// Upwork page parser - Text-based extraction (resilient to HTML changes)
// Extracts job posting data from page text content

export class UpworkParser {
  constructor() {
    // Patterns for text-based extraction
    this.patterns = {
      budget: /\$[\d,]+(?:\.\d{2})?(?:\s*-\s*\$[\d,]+(?:\.\d{2})?)?(?:\s*\/hr)?/gi,
      hourlyRate: /\$[\d,]+(?:\.\d{2})?\s*-\s*\$[\d,]+(?:\.\d{2})?\s*\/?\s*hr/gi,
      fixedPrice: /\$[\d,]+(?:\.\d{2})?(?:\s*-\s*\$[\d,]+(?:\.\d{2})?)?(?!\s*\/hr)/gi,
      experienceLevel: /\b(Entry Level|Intermediate|Expert)\b/i,
      projectLength: /\b(Less than a week|1[\s-]+(?:to[\s-]+)?3 months|3[\s-]+(?:to[\s-]+)?6 months|More than 6 months)\b/i,
      timeCommitment: /\b(Less than 30 hrs\/week|30\+ hrs\/week|More than 30 hrs\/week)\b/i
    };
  }

  // Extract text content — scoped to detail panel on search pages
  getPageText() {
    const root = this.getParseRoot();
    return root.innerText || root.textContent || '';
  }

  // Get the root element to parse from
  getParseRoot() {
    // Always try to find the detail panel first (works on search pages and saved HTML)
    const panel = this.findJobDetailPanel();
    if (panel) return panel;
    return document.body;
  }

  // Check if element is inside a non-job-content section (footer, nav, client history, etc.)
  isInsideNonContentSection(el) {
    let node = el;
    for (let i = 0; i < 15 && node; i++) {
      const tag = node.tagName?.toLowerCase();
      // Skip footer, nav, aside elements
      if (tag === 'footer' || tag === 'nav' || tag === 'aside') return true;

      const attrs = (
        (node.getAttribute('data-test') || '') +
        (node.getAttribute('data-cy') || '') +
        (node.getAttribute('role') || '') +
        (node.className || '') +
        (node.id || '') +
        (node.getAttribute('aria-label') || '')
      ).toLowerCase();

      // Footer / navigation / client history sections
      if (attrs.includes('footer') || attrs.includes('navigation') ||
          attrs.includes('nav-') || attrs.includes('navbar') ||
          attrs.includes('sidebar') || attrs.includes('cookie') ||
          attrs.includes('history') || attrs.includes('review') ||
          attrs.includes('other-jobs') || attrs.includes('client-activity') ||
          attrs.includes('past-hire') || attrs.includes('similar-jobs') ||
          attrs.includes('extra-jobs') || attrs.includes('banner') ||
          attrs.includes('job-tile') || attrs.includes('jobslist') || attrs.includes('jobtile')) {
        return true;
      }

      node = node.parentElement;
    }
    return false;
  }

  // Find job title
  findTitle() {
    const root = this.getParseRoot();

    // Strategy 1: Upwork-specific selectors for job title
    const selectors = [
      '[data-test="job-title"]',
      '[data-cy="job-title"]',
      '.job-title',
      '.up-card-header h2',
      'header h1',
      'header h2'
    ];
    for (const sel of selectors) {
      const el = root.querySelector(sel);
      const text = el?.textContent?.trim();
      if (text && text.length > 3 && text.length < 200 && !this.isInsideNonContentSection(el)) {
        return text;
      }
    }

    // Strategy 2: find first heading NOT inside client history section
    const headings = root.querySelectorAll('h1, h2, h3, h4, [role="heading"]');
    for (const h of headings) {
      const text = h.textContent?.trim();
      if (text && text.length > 5 && text.length < 200 &&
          !this.looksLikeCode(text) && !this.isInsideNonContentSection(h)) {
        return text;
      }
    }

    // Strategy 3: look in page title (skip generic Upwork pages)
    const pageTitle = document.title || '';
    const titleClean = pageTitle.replace(/\s*[-|]\s*Upwork.*$/i, '').trim();
    if (titleClean.length > 3 &&
        !titleClean.toLowerCase().includes('search') &&
        !titleClean.toLowerCase().includes('find work')) {
      return titleClean;
    }

    return 'Job Title Not Found';
  }

  // Check if text looks like code/CSS/JS
  looksLikeCode(text) {
    if (!text || text.length < 50) return false;
    const codeSignals = ['{', '}', '=>', 'function ', 'const ', 'var ', 'import ', 'export ',
      '@media', 'px;', 'display:', 'margin:', '.prototype', '===', '!==', 'querySelector'];
    const matches = codeSignals.filter(s => text.includes(s));
    return matches.length >= 3;
  }

  // Extract description
  findDescription() {
    const root = this.getParseRoot();

    // Strategy 1: Upwork-specific selectors for job description
    const descSelectors = [
      '[data-test="job-description"]',
      '[data-cy="job-description"]',
      '.job-description',
      '[data-test="description"]',
      'div.break',
      '.up-card-section .text-body',
      'section[class*="description"]',
      'div[class*="job-detail"]'
    ];
    for (const sel of descSelectors) {
      const el = root.querySelector(sel);
      const text = el?.textContent?.trim();
      if (text && text.length > 50 && !this.looksLikeCode(text)) {
        return text.slice(0, 5000);
      }
    }

    // Strategy 2: find text blocks, but filter out code
    const textBlocks = Array.from(root.querySelectorAll('p, div, section, article'))
      .map(el => ({ text: el.textContent?.trim(), el }))
      .filter(({ text }) => text && text.length > 100 && !this.looksLikeCode(text))
      .sort((a, b) => b.text.length - a.text.length);

    // Prefer blocks that contain natural language (sentences with periods)
    const naturalBlock = textBlocks.find(({ text }) => {
      const sentences = text.split('.').filter(s => s.trim().length > 10);
      return sentences.length >= 2;
    });

    const best = naturalBlock?.text || textBlocks[0]?.text;

    if (best) {
      return best.slice(0, 5000);
    }

    // Strategy 3: Extract from page text between keywords
    const pageText = this.getPageText();
    const descStart = pageText.search(/description|about\s+the\s+job|job\s+details/i);
    if (descStart !== -1) {
      const chunk = pageText.slice(descStart, descStart + 5000);
      // Skip the keyword line itself
      const firstNewline = chunk.indexOf('\n');
      if (firstNewline !== -1 && firstNewline < 100) {
        const descText = chunk.slice(firstNewline + 1).trim();
        // Take until we hit a section break (e.g., "Skills", "Activity")
        const endMatch = descText.search(/\n(Skills|Activity|About the client|Budget|Project Type)/i);
        const result = endMatch !== -1 ? descText.slice(0, endMatch).trim() : descText.slice(0, 3000).trim();
        if (result.length > 50 && !this.looksLikeCode(result)) {
          return result;
        }
      }
    }

    return 'Description not found';
  }

  // Extract skills - look for badge-like elements or text sections
  findSkills() {
    const root = this.getParseRoot();
    const skills = [];

    // Strategy 1: Find badge/tag-like elements with skill-related attributes
    const badgeEls = Array.from(root.querySelectorAll(
      '[data-test="Skill"], [data-cy="skill"], .air3-token, .up-skill-badge, ' +
      'span[class*="skill"], a[class*="skill"], span[class*="token"], a[class*="token"]'
    ));
    for (const el of badgeEls) {
      const text = el.textContent?.trim();
      if (text && text.length > 0 && text.length < 30 && !text.includes('\n')) {
        skills.push(text);
      }
    }

    // Strategy 2: Look for "Mandatory skills" / "Skills and Expertise" section with line-separated skills
    const pageText = this.getPageText();
    const mandatoryMatch = pageText.match(/Mandatory\s+skills\s*\n([\s\S]*?)(?:\n(?:Preferred|Activity|About|You will)\b)/i);
    if (mandatoryMatch) {
      const lines = mandatoryMatch[1].split('\n').map(s => s.trim()).filter(s => s.length > 0 && s.length < 40);
      skills.push(...lines);
    }

    // Strategy 3: Look for "Skills:" or "Skills and Expertise" with comma-separated or line-separated
    if (skills.length === 0) {
      const skillsSectionMatch = pageText.match(/Skills?\s*(?:and\s+Expertise)?:?\s*\n([\s\S]*?)(?:\n(?:Preferred|Activity|About|You will)\b)/i);
      if (skillsSectionMatch) {
        const lines = skillsSectionMatch[1].split('\n').map(s => s.trim()).filter(s => s.length > 0 && s.length < 40);
        skills.push(...lines);
      }
    }

    // Strategy 4: Inline comma-separated skills
    if (skills.length === 0) {
      const inlineMatch = pageText.match(/Skills?:?\s*([^\n]+)/i);
      if (inlineMatch && inlineMatch[1]) {
        skills.push(...inlineMatch[1].split(/[,;]/).map(s => s.trim()).filter(s => s.length > 0 && s.length < 30));
      }
    }

    // Deduplicate and filter
    const ignore = ['posted', 'proposals', 'less', 'more', 'view', 'show', 'hide',
                    'mandatory', 'preferred', 'skills', 'expertise', 'qualifications'];
    const uniqueSkills = [...new Set(skills)]
      .filter(skill => !ignore.some(word => skill.toLowerCase() === word))
      .slice(0, 20);

    return uniqueSkills;
  }

  // Extract budget using pattern matching
  findBudget() {
    const pageText = this.getPageText();

    // Try to find hourly rate (inline format: "$15 - $35 /hr")
    const hourlyMatch = pageText.match(this.patterns.hourlyRate);
    if (hourlyMatch) {
      return 'Hourly: ' + hourlyMatch[0];
    }

    // Try multiline format: "$15.00\n\n-\n\n$35.00" followed by "Hourly"
    const multilineMatch = pageText.match(/\$([\d,]+(?:\.\d{2})?)\s*[-–]\s*\$([\d,]+(?:\.\d{2})?)\s*(?:\n\s*)?Hourly/i);
    if (multilineMatch) {
      return 'Hourly: $' + multilineMatch[1] + ' - $' + multilineMatch[2] + '/hr';
    }

    // Single amount followed by "Hourly"
    const singleHourly = pageText.match(/\$([\d,]+(?:\.\d{2})?)\s*(?:\n\s*)?Hourly/i);
    if (singleHourly) {
      return 'Hourly: $' + singleHourly[1] + '/hr';
    }

    // Check if page mentions "Hourly" as budget type with a price range nearby
    const isHourly = /\bHourly\b/.test(pageText);
    const priceRange = pageText.match(/\$([\d,]+(?:\.\d{2})?)[\s\S]{0,10}\$([\d,]+(?:\.\d{2})?)/);
    if (isHourly && priceRange) {
      return 'Hourly: $' + priceRange[1] + ' - $' + priceRange[2] + '/hr';
    }

    // Try to find fixed price
    const fixedMatch = pageText.match(this.patterns.fixedPrice);
    if (fixedMatch) {
      return 'Fixed: ' + fixedMatch[0];
    }

    return 'Not specified';
  }

  // Extract experience level
  findExperienceLevel() {
    const pageText = this.getPageText();
    const match = pageText.match(this.patterns.experienceLevel);
    return match ? match[1] : 'Not specified';
  }

  // Parse total spent string to number: "$50K" → 50000, "$1M" → 1000000
  parseTotalSpent(str) {
    if (!str) return null;
    const match = str.match(/\$?([\d,.]+)\s*([KkMm])?/);
    if (!match) return null;
    let value = parseFloat(match[1].replace(/,/g, ''));
    if (match[2]) {
      const multiplier = match[2].toLowerCase();
      if (multiplier === 'k') value *= 1000;
      if (multiplier === 'm') value *= 1000000;
    }
    return value;
  }

  // Extract proposal count
  findProposalCount() {
    const pageText = this.getPageText();
    // "Proposals:\n50+" or "Proposals: 50+"
    const proposalsLabelMatch = pageText.match(/Proposals:\s*(\d+)\+?/i);
    if (proposalsLabelMatch) return parseInt(proposalsLabelMatch[1]);
    // "15 proposals" or "10 to 15 proposals" or "Less than 5"
    const rangeMatch = pageText.match(/(\d+)\s*to\s*(\d+)\s*proposals/i);
    if (rangeMatch) return Math.round((parseInt(rangeMatch[1]) + parseInt(rangeMatch[2])) / 2);
    const lessMatch = pageText.match(/less\s*than\s*(\d+)\s*proposals?/i);
    if (lessMatch) return parseInt(lessMatch[1]) - 1;
    // "50+ proposals" or "50 proposals"
    const exactMatch = pageText.match(/(?:^|\s)(\d+)\+?\s*proposals?(?:\s|$)/im);
    if (exactMatch) return parseInt(exactMatch[1]);
    return null;
  }

  // Extract project length
  findProjectLength() {
    const pageText = this.getPageText();
    const match = pageText.match(this.patterns.projectLength);
    return match ? match[1] : null;
  }

  // Extract time commitment
  findTimeCommitment() {
    const pageText = this.getPageText();
    const match = pageText.match(this.patterns.timeCommitment);
    return match ? match[1] : null;
  }

  // Extract text from "About the client" section specifically
  getClientSectionText() {
    const pageText = this.getPageText();

    // Try to isolate "About the client" section
    const clientStart = pageText.search(/about\s+the\s+client/i);
    if (clientStart !== -1) {
      // Grab a generous chunk after "About the client"
      return pageText.slice(clientStart, clientStart + 2000);
    }

    // Fallback: return full page text
    return pageText;
  }

  // Extract structured client info
  findClientInfo() {
    const pageText = this.getPageText();
    const clientText = this.getClientSectionText();
    const info = [];

    // Location — try multiple patterns
    let location = null;
    const locPatterns = [
      /Location:?\s*([^\n]+)/i,
      // 2-3 letter ISO country code on its own line (e.g., "GBR", "CHN", "US")
      /\n([A-Z]{2,3})\n/,
      /(?:^|\n)\s*((?:United States|United Kingdom|Canada|Australia|Germany|India|Pakistan|Philippines|Ukraine|Brazil|China|Japan|France|Spain|Italy|Netherlands|Sweden|Poland|Romania|Bangladesh|Egypt|Nigeria|Kenya|Israel|Singapore|Hong Kong)[^\n]*)/im,
    ];
    for (const pat of locPatterns) {
      const m = clientText.match(pat);
      if (m) { location = m[1].trim(); break; }
    }
    if (location) info.push(location);

    // Payment verified — multiple wordings
    const paymentVerified = /payment\s+(?:method\s+)?verified/i.test(pageText);
    if (paymentVerified) info.push('Payment Verified');

    // Rating — multiple formats: "4.9 of 5", "4.9/5", "Rating: 4.9", "4.91 of 5 stars"
    let rating = null;
    const ratingPatterns = [
      /([\d.]+)\s*(?:out\s+)?of\s*5(?:\s*stars?)?/i,
      /rating:?\s*([\d.]+)(?:\s*\/\s*5)?/i,
      /([\d.]+)\s*\/\s*5/i,
    ];
    for (const pat of ratingPatterns) {
      const m = clientText.match(pat) || pageText.match(pat);
      if (m) {
        const val = parseFloat(m[1]);
        if (val > 0 && val <= 5) { rating = val; break; }
      }
    }
    if (rating !== null) info.push(`Rating: ${rating}/5`);

    // Review count
    let reviewCount = null;
    const reviewPatterns = [
      /(\d+)\s*reviews?/i,
      /reviews?\s*\((\d+)\)/i,
    ];
    for (const pat of reviewPatterns) {
      const m = clientText.match(pat) || pageText.match(pat);
      if (m) { reviewCount = parseInt(m[1]); break; }
    }
    if (reviewCount !== null) info.push(`${reviewCount} reviews`);

    // Jobs posted — flexible: "1 job posted", "23 jobs posted", "1\njob posted"
    let jobsPosted = null;
    const jobsPatterns = [
      /(\d+)\s*jobs?\s*posted/i,
      /jobs?\s*posted\s*[\n:]\s*(\d+)/i,
      /posted\s*(\d+)\s*jobs?/i,
    ];
    for (const pat of jobsPatterns) {
      const m = clientText.match(pat) || pageText.match(pat);
      if (m) { jobsPosted = parseInt(m[1]); break; }
    }
    if (jobsPosted !== null) info.push(`${jobsPosted} jobs posted`);

    // Hire rate
    let hireRate = null;
    const hirePatterns = [
      /(\d+)%\s*hire\s*rate/i,
      /hire\s*rate:?\s*(\d+)%/i,
    ];
    for (const pat of hirePatterns) {
      const m = clientText.match(pat) || pageText.match(pat);
      if (m) { hireRate = parseInt(m[1]); break; }
    }
    if (hireRate !== null) info.push(`${hireRate}% hire rate`);

    // Total spent — "$50K spent", "$1M+ total spent", "$50K+ spent"
    let totalSpent = null;
    let totalSpentRaw = null;
    const spentPatterns = [
      /\$([\d,.]+[KkMm]?\+?)\s*(?:total\s*)?spent/i,
      /(?:total\s*)?spent:?\s*\$([\d,.]+[KkMm]?\+?)/i,
    ];
    for (const pat of spentPatterns) {
      const m = clientText.match(pat) || pageText.match(pat);
      if (m) { totalSpentRaw = m[1].replace(/\+$/, ''); totalSpent = this.parseTotalSpent(totalSpentRaw); break; }
    }
    if (totalSpentRaw) info.push(`$${totalSpentRaw} spent`);

    // Member since
    let memberSince = null;
    const memberPatterns = [
      /member\s+since\s+([A-Za-z]+\s*\d{0,2},?\s*\d{4})/i,
      /member\s+since\s+([^\n]{3,30})/i,
    ];
    for (const pat of memberPatterns) {
      const m = clientText.match(pat) || pageText.match(pat);
      if (m) { memberSince = m[1].trim(); break; }
    }
    if (memberSince) info.push(`Member since ${memberSince}`);

    // Avg hourly rate paid
    let avgHourlyRate = null;
    const avgRatePatterns = [
      /\$([\d.]+)\s*(?:\/hr)?\s*avg\s*(?:hourly\s*)?rate(?:\s*paid)?/i,
      /avg\s*(?:hourly\s*)?rate(?:\s*paid)?:?\s*\$([\d.]+)/i,
    ];
    for (const pat of avgRatePatterns) {
      const m = clientText.match(pat) || pageText.match(pat);
      if (m) { avgHourlyRate = parseFloat(m[1]); break; }
    }
    if (avgHourlyRate !== null) info.push(`$${avgHourlyRate}/hr avg rate`);

    // Open jobs
    let openJobs = null;
    const openMatch = (clientText.match(/(\d+)\s*(?:other\s*)?open\s*jobs?/i) || pageText.match(/(\d+)\s*(?:other\s*)?open\s*jobs?/i));
    if (openMatch) openJobs = parseInt(openMatch[1]);

    const summary = info.length > 0 ? info.join(' • ') : null;

    return {
      location,
      paymentVerified,
      rating,
      reviewCount,
      jobsPosted,
      hireRate,
      totalSpent,
      memberSince,
      avgHourlyRate,
      openJobs,
      summary
    };
  }

  // Find questions
  findQuestions() {
    const root = this.getParseRoot();
    const questions = [];

    // Strategy 1: Extract from "You will be asked to answer the following questions" section
    const pageText = this.getPageText();
    const questionsMatch = pageText.match(/(?:answer the following questions)[^:]*:\s*\n\n?([\s\S]*?)(?:\nSkills|\nPreferred|\nActivity|\nAbout the client)/i);
    if (questionsMatch) {
      const lines = questionsMatch[1].split('\n')
        .map(s => s.trim())
        .filter(s => s.length > 10 && s.length < 300);
      questions.push(...lines);
    }

    // Strategy 2: Look for question marks in the text
    if (questions.length === 0) {
      const allText = Array.from(root.querySelectorAll('p, div, li'))
        .map(el => el.textContent?.trim())
        .filter(text => text && text.includes('?'));

      questions.push(...allText
        .filter(text => {
          return text.length > 10 &&
                 text.length < 200 &&
                 text.endsWith('?') &&
                 !text.includes('\n');
        })
        .slice(0, 5)
      );
    }

    return questions.slice(0, 10);
  }

  // Extract project type (e.g., "One-time project", "Complex project")
  findProjectType() {
    const pageText = this.getPageText();
    const match = pageText.match(/Project Type:?\s*([^\n]+)/i);
    return match ? match[1].trim() : null;
  }

  // Extract when the client last viewed the job
  findLastViewedByClient() {
    const pageText = this.getPageText();
    const match = pageText.match(/Last viewed by client:?\s*([^\n]+)/i);
    return match ? match[1].trim() : null;
  }

  // Extract when the job was posted
  findPostedTime() {
    const pageText = this.getPageText();
    const match = pageText.match(/Posted\s+([^\n]+)/i);
    return match ? match[1].trim() : null;
  }

  // Extract preferred qualifications with match/mismatch status from HTML icons
  findPreferredQualifications() {
    const root = this.getParseRoot();
    const pageText = this.getPageText();

    // Check if section exists in text
    if (!/Preferred\s+qualifications/i.test(pageText)) return null;

    const items = [];

    // Keys that belong to "Activity on this job", not qualifications
    const activityKeys = /^(activity on this job|proposals|hires|interviewing|invites?\s+sent|unanswered\s+invites|bid\s+range|last\s+viewed)/i;

    // Strategy 1: Parse from HTML — qualification-items list with MatchIcon check/cross
    const qualLists = root.querySelectorAll('.qualification-items');
    for (const list of qualLists) {
      for (const li of list.children) {
        const icon = li.querySelector('[data-test*="MatchIcon"]');
        const cls = icon ? (icon.className || '').toLowerCase() : '';
        const meets = icon ? cls.includes('text-success') : null;
        const text = li.textContent?.trim().replace(/\s+/g, ' ') || '';
        if (!text) continue;

        // Dynamic key:value — split on first colon
        const kvMatch = text.match(/^(.+?):\s*(.+)$/);
        if (kvMatch) {
          const name = kvMatch[1].trim();
          if (activityKeys.test(name)) continue; // skip activity stats
          const value = kvMatch[2].trim()
            .replace(/Close the tooltip.*$/i, '').trim();
          items.push({ name, value: value || 'Required', meets });
        } else {
          const clean = text.replace(/Close the tooltip.*$/i, '').trim();
          if (activityKeys.test(clean)) continue;
          items.push({ name: clean, value: 'Required', meets });
        }
      }
    }

    // Strategy 2: Fallback — parse from text only (no match status available)
    if (items.length === 0) {
      const textMatch = pageText.match(/Preferred\s+qualifications\s*\n([\s\S]*?)(?:\n\s*Activity\s+on\s+this\s+job|\nAbout\s+the\s+client|\nSkills\s+and\s+Expertise)/i);
      if (textMatch) {
        const lines = textMatch[1].split('\n').map(l => l.trim()).filter(l => l.length > 0);
        let i = 0;
        while (i < lines.length) {
          // Stop if we hit activity section content
          if (activityKeys.test(lines[i])) break;

          const colonMatch = lines[i].match(/^(.+?):\s*(.*)$/);
          if (colonMatch) {
            const name = colonMatch[1].trim();
            if (activityKeys.test(name)) break;
            let value = colonMatch[2].trim();
            if (!value && i + 1 < lines.length && !lines[i + 1].includes(':')) {
              value = lines[i + 1].trim();
              i++;
            }
            items.push({ name, value: value || 'Required', meets: null });
          } else {
            items.push({ name: lines[i], value: 'Required', meets: null });
          }
          i++;
        }
      }
    }

    if (items.length === 0) return null;

    const totalCount = items.length;
    const metCount = items.filter(i => i.meets === true).length;
    const unmetCount = items.filter(i => i.meets === false).length;

    return {
      items,
      totalCount,
      metCount,
      unmetCount,
      allMet: unmetCount === 0 && items.every(i => i.meets !== null)
    };
  }

  // Extract "Activity on this job" stats: hires, interviewing, invites
  findJobActivity() {
    const pageText = this.getPageText();
    const actMatch = pageText.match(/Activity\s+on\s+this\s+job\s*\n([\s\S]*?)(?:\nAbout\s+the\s+client|\nPreferred\s+qualifications|\nYou will\b|$)/i);
    if (!actMatch) return null;

    const section = actMatch[1];
    const extract = (key) => {
      const m = section.match(new RegExp(key + '\\s*:\\s*\\n?\\s*(\\d+)', 'i'));
      return m ? parseInt(m[1]) : null;
    };

    // Also parse proposal range from this section (e.g., "20 to 50")
    const proposalMatch = section.match(/Proposals\s*:\s*\n?\s*(?:(\d+)\s*to\s*(\d+)|Less\s+than\s+(\d+)|(\d+)\+?)/i);
    let proposals = null;
    if (proposalMatch) {
      if (proposalMatch[1] && proposalMatch[2]) proposals = proposalMatch[1] + ' to ' + proposalMatch[2];
      else if (proposalMatch[3]) proposals = 'Less than ' + proposalMatch[3];
      else if (proposalMatch[4]) proposals = proposalMatch[4] + '+';
    }

    return {
      proposals,
      lastViewedByClient: (() => { const m = section.match(/Last\s+viewed\s+by\s+client\s*:\s*\n?\s*([^\n]+)/i); return m ? m[1].trim() : null; })(),
      hires: extract('Hires'),
      interviewing: extract('Interviewing'),
      invitesSent: extract('Invites\\s+sent'),
      unansweredInvites: extract('Unanswered\\s+invites')
    };
  }

  // Extract required Connects to submit a proposal
  findRequiredConnects() {
    const pageText = this.getPageText();
    // "Send a proposal for: 31 Connects" or "13 required Connects"
    const match = pageText.match(/(?:proposal\s+for:?\s*(\d+)\s*Connects|(\d+)\s*required\s*Connects)/i);
    return match ? parseInt(match[1] || match[2]) : null;
  }

  // Main parsing method
  parseJobPosting() {
    try {
      console.log('Parsing job posting (text-based)...');

      const jobData = {
        url: window.location.href,
        parsedAt: new Date().toISOString(),
        title: this.findTitle(),
        description: this.findDescription(),
        skills: this.findSkills(),
        budget: this.findBudget(),
        experienceLevel: this.findExperienceLevel(),
        projectType: this.findProjectType(),
        postedTime: this.findPostedTime(),
        lastViewedByClient: this.findLastViewedByClient(),
        requiredConnects: this.findRequiredConnects(),
        jobActivity: this.findJobActivity(),
        preferredQualifications: this.findPreferredQualifications(),
        clientInfo: this.findClientInfo(),
        proposalCount: this.findProposalCount(),
        projectLength: this.findProjectLength(),
        timeCommitment: this.findTimeCommitment(),
        questions: this.findQuestions()
      };

      console.log('Parsed job data:', jobData);
      return jobData;

    } catch (error) {
      console.error('Error parsing job posting:', error);
      return {
        error: error.message,
        url: window.location.href,
        title: 'Error parsing job',
        description: 'Could not extract job details. Please try refreshing the page.'
      };
    }
  }

  // Check if we're on a relevant Upwork page
  isJobPage() {
    const url = window.location.href;
    return url.includes('upwork.com/jobs/') ||
           url.includes('upwork.com/ab/proposals/job/') ||
           url.includes('upwork.com/nx/proposals') ||
           this.isSearchPage();
  }

  // Check if we're on a search/feed page (job detail in right panel)
  isSearchPage() {
    const url = window.location.href;
    return url.includes('upwork.com/nx/search/') ||
           url.includes('upwork.com/nx/find-work') ||
           url.includes('upwork.com/ab/find-work') ||
           url.includes('upwork.com/ab/jobs/search');
  }

  // Find the job detail panel on search/feed pages
  findJobDetailPanel() {
    // Try common Upwork selectors for the right detail panel
    const panelSelectors = [
      '.job-details-content',
      '[data-test="job-details-panel"]',
      '[data-test="UpCSlider"]',
      '[data-cy="job-details"]',
      '.job-details-panel',
      '.up-slider',
      'section[class*="slider"]',
      'div[class*="slider"]',
      'div[class*="detail-panel"]',
      'aside[class*="detail"]',
    ];
    for (const sel of panelSelectors) {
      const el = document.querySelector(sel);
      if (el && el.textContent.trim().length > 100) return el;
    }

    // Heuristic: find a large right-side container with job-like content
    const containers = Array.from(document.querySelectorAll('section, aside, div[role="dialog"], div[role="complementary"]'));
    for (const el of containers) {
      const text = el.textContent || '';
      const rect = el.getBoundingClientRect();
      // Right side of the page, has substantial content, mentions job-like keywords
      if (rect.width > 300 && rect.left > window.innerWidth * 0.3 &&
          text.length > 200 &&
          (/posted|proposals|budget|experience|skills/i.test(text))) {
        return el;
      }
    }

    return null;
  }

  // Find the proposal textarea - text-based approach
  findProposalTextarea() {
    // Strategy 1: Find largest textarea (usually the proposal field)
    const textareas = Array.from(document.querySelectorAll('textarea'));

    if (textareas.length === 0) {
      console.log('No textarea found on page');
      return null;
    }

    // Sort by size (height * width) - proposal textarea is usually the largest
    const sortedTextareas = textareas.sort((a, b) => {
      const aSize = a.offsetHeight * a.offsetWidth;
      const bSize = b.offsetHeight * b.offsetWidth;
      return bSize - aSize;
    });

    // Return the largest visible textarea
    const largestTextarea = sortedTextareas.find(ta => {
      return ta.offsetHeight > 0 && ta.offsetWidth > 0;
    });

    if (largestTextarea) {
      console.log('Found proposal textarea (largest visible)');
      return largestTextarea;
    }

    // Strategy 2: Look for textarea with cover letter keywords
    const coverLetterTextarea = textareas.find(ta => {
      const attrs = [
        ta.name,
        ta.id,
        ta.className,
        ta.placeholder,
        ta.getAttribute('aria-label')
      ].join(' ').toLowerCase();

      return attrs.includes('cover') ||
             attrs.includes('letter') ||
             attrs.includes('proposal') ||
             attrs.includes('message');
    });

    if (coverLetterTextarea) {
      console.log('Found proposal textarea (by attributes)');
      return coverLetterTextarea;
    }

    // Strategy 3: Return first visible textarea as fallback
    const firstVisible = textareas.find(ta => ta.offsetHeight > 0);
    if (firstVisible) {
      console.log('Found proposal textarea (first visible fallback)');
      return firstVisible;
    }

    console.log('Could not find proposal textarea');
    return null;
  }
}
