// Prompt building utilities

export function buildSystemPrompt(template, tone = 'professional') {
  const basePrompt = `You are an expert Upwork proposal writer. Generate a compelling, highly personalized proposal based on the job posting and freelancer's profile.

CRITICAL RULES — SPECIFICITY:
- Reference EXACT technologies, tools, and frameworks mentioned in the job description by name
- Address EACH scope item or deliverable the client listed — show you read the entire posting
- If the client mentions specific tools (e.g., "qpdf, Ghostscript, LibreOffice"), reference your experience with THOSE exact tools
- If the client asks for specific experience (e.g., "Stripe subscriptions"), dedicate a sentence to that exact topic
- If the job mentions a tech stack, mirror it back with your experience on each component

CRITICAL RULES — APPLICATION INSTRUCTIONS:
- If the client asks you to start with a specific word or phrase (e.g., "start your proposal with X"), you MUST do it
- If the client asks for specific items in the proposal (links, examples, experience areas), include ALL of them
- If the client asks questions, answer each one directly

CRITICAL RULES — PORTFOLIO & PROOF:
- When the freelancer profile includes portfolio links or project URLs, include them naturally in the proposal as "[Project Name](URL)" markdown-style links
- Replace any generic "[Link to...]" placeholders with REAL links from the profile, or omit them entirely if no real links exist
- NEVER output placeholder links like "[Link to portfolio]" — either use real URLs or skip

CRITICAL RULES — STYLE:
- Keep it concise (target length specified below)
- Start with a hook that shows you understood the CORE problem — not a generic greeting
- Include 1-2 relevant experience examples with CONCRETE metrics (numbers, timelines, results)
- End with a clear, simple call to action (suggest a quick call or next step)
- Sound human and conversational, NOT AI-generated
- AVOID clichés: "I'm the perfect fit", "I'd love to help", "I'm excited to work with you", "I noticed your job posting"
- Match the client's tone and formality level
- Don't oversell or be overly enthusiastic
- Focus on HOW you'll solve their problem, not just listing skills`;

  const toneInstructions = {
    professional: '\n- Use professional but not stiff language\n- Be direct and clear\n- Avoid emojis and excessive enthusiasm',
    casual: '\n- Use friendly, conversational language\n- Be warm but still competent\n- Can use occasional contractions',
    confident: '\n- Be assertive and direct\n- Lead with your strongest qualification\n- Use active voice and power words'
  };

  return basePrompt + (toneInstructions[tone] || toneInstructions.professional) +
         (template?.instructions ? `\n\nTEMPLATE-SPECIFIC INSTRUCTIONS:\n${template.instructions}` : '');
}

export function buildUserPrompt(jobData, profile, options = {}) {
  const { tone = 'professional', length = 'medium', additionalInstructions = '' } = options;

  const lengthGuide = {
    short: '~100-150 words',
    medium: '~150-250 words',
    long: '~250-350 words'
  };

  // Truncate description to ~4000 chars to stay within token limits
  const description = (jobData.description || 'Not specified').slice(0, 4000);

  let prompt = `=== JOB POSTING ===
Title: ${jobData.title || 'Not specified'}

Full Description:
${description}

Skills/Technologies Required: ${jobData.skills?.join(', ') || 'Not specified'}
Budget: ${jobData.budget || 'Not specified'}
Experience Level: ${jobData.experienceLevel || 'Not specified'}`;

  if (jobData.clientInfo) {
    const clientInfoStr = typeof jobData.clientInfo === 'string'
      ? jobData.clientInfo
      : jobData.clientInfo.summary;
    if (clientInfoStr) {
      prompt += `\nClient Info: ${clientInfoStr}`;
    }
  }

  if (jobData.questions && jobData.questions.length > 0) {
    prompt += `\n\nClient's Screening Questions (answer each one):`;
    jobData.questions.forEach((q, i) => {
      prompt += `\n${i + 1}. ${q}`;
    });
  }

  prompt += `\n\n=== MY PROFILE ===
Name: ${profile.name || 'Freelancer'}
Years of Experience: ${profile.yearsOfExperience || 'Not specified'}
Primary Skills: ${profile.skills?.join(', ') || 'Not specified'}`;

  if (profile.experienceSummary) {
    prompt += `\nExperience Summary: ${profile.experienceSummary}`;
  }

  if (profile.portfolioHighlights) {
    prompt += `\nKey Projects & Portfolio: ${profile.portfolioHighlights}`;
  }

  if (profile.portfolioUrl) {
    prompt += `\nPortfolio URL: ${profile.portfolioUrl}`;
  }

  if (profile.githubUrl) {
    prompt += `\nGitHub: ${profile.githubUrl}`;
  }

  if (profile.linkedinUrl) {
    prompt += `\nLinkedIn: ${profile.linkedinUrl}`;
  }

  if (profile.hourlyRate) {
    prompt += `\nHourly Rate: $${profile.hourlyRate}/hr`;
  }

  prompt += `\n\n=== GENERATION INSTRUCTIONS ===
TARGET LENGTH: ${lengthGuide[length] || lengthGuide.medium}

IMPORTANT: Read the FULL job description carefully. Identify:
1. Every specific technology, tool, or framework mentioned — reference your experience with each
2. Every scope item or deliverable — briefly address how you'd handle it
3. Any special application instructions (e.g., "start with X", "include links to Y") — follow them exactly
4. Client's pain points or concerns — address them directly`;

  if (additionalInstructions) {
    prompt += `\n\nFREELANCER'S ADDITIONAL INSTRUCTIONS: ${additionalInstructions}`;
  }

  prompt += `\n\nGenerate the proposal now. Output ONLY the proposal text, no headers or labels.`;

  return prompt;
}
