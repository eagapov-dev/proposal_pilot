# Quick Start Guide

Get ProposalPilot running in 5 minutes!

## Prerequisites

- Node.js v18+ ([Download](https://nodejs.org/))
- Google Chrome browser
- Anthropic API key ([Get one here](https://console.anthropic.com/settings/keys))

## Installation Steps

### 1. Install Dependencies

```bash
cd proposal_pilot
npm install
```

This will install:

- React & React DOM
- Vite (build tool)
- Tailwind CSS
- Chrome types

### 2. Build the Extension

```bash
npm run build
```

Or use the build script:

```bash
./scripts/build-extension.sh
```

This creates a `dist/` folder with your extension.

### 3. Load Extension in Chrome

1. Open Chrome and navigate to: `chrome://extensions/`

2. Enable **Developer mode** (toggle in top-right corner)

3. Click **"Load unpacked"**

4. Select the `dist/` folder from this project

5. You should see ProposalPilot appear in your extensions!

### 4. Configure the Extension

1. **Click the ProposalPilot icon** in your Chrome toolbar (you may need to pin it)

2. **Open the side panel** (or click "Open Side Panel" in popup)

3. **Go to Settings tab**

4. **Add your Anthropic API Key**:

   - Visit https://console.anthropic.com/settings/keys
   - Create a new API key
   - Copy and paste it into the "API Key" field

5. **Fill out your freelancer profile**:
   - Name
   - Skills (e.g., "React, Node.js, TypeScript")
   - Experience summary
   - Portfolio highlights
   - Years of experience
   - Hourly rate

6. **Click "Save Settings"**

### 5. Test It Out!

1. **Navigate to an Upwork job page**:

   - Go to https://www.upwork.com/
   - Browse to any job posting
   - Or use direct link: `https://www.upwork.com/jobs/...`

2. **Look for the "✨ Generate with AI" button**:

   - Should appear above or near the proposal textarea
   - If you don't see it, refresh the page

3. **Click the button** to open the side panel with job details loaded

4. **Generate a proposal**:

   - Select template (Web Dev, General, etc.)
   - Choose tone (Professional, Casual, Confident)
   - Select length (Short, Medium, Long)
   - Click "✨ Generate Proposal"

5. **Use the proposal**:
   - Click "Copy" to copy to clipboard
   - Click "Insert" to insert directly into Upwork's field
   - Click "Save to History" to track it

## Troubleshooting

### "Button doesn't appear on Upwork"

- Make sure you're on a job page URL containing `/jobs/` or `/proposals/job/`
- Refresh the page
- Check browser console for errors (F12 → Console)
- Upwork may have changed their page structure (selectors need updating)

### "API Error" when generating

- Verify your API key is correct
- Check your Anthropic account has credits
- Make sure you're not hitting rate limits (max 10 requests/min)
- Check the background worker console: `chrome://extensions/` → Inspect service worker

### "Build failed"

- Delete `node_modules` and run `npm install` again
- Make sure you have Node v18 or higher: `node --version`
- Try `npm cache clean --force` then reinstall

### Extension doesn't load in Chrome

- Make sure you selected the `dist` folder, not the project root
- Check for errors in `chrome://extensions/`
- Try rebuilding: `npm run build`

## Next Steps

### Customize Templates

1. Go to Templates tab in the side panel
2. Click "+ New Template"
3. Create templates specific to your work

### Track Your Success

1. Update proposal statuses in History tab:
   - Mark as "Sent" when submitted
   - Update to "Got Interview" or "Hired" when successful
2. View analytics in Stats tab

### Development

Want to modify the extension? See [DEVELOPMENT.md](DEVELOPMENT.md) for:

- Project structure
- Making code changes
- Debugging tips
- Testing checklist

## Cost Estimate

ProposalPilot uses your Anthropic API key. Costs per proposal:

- **Claude Sonnet 4**: ~$0.01-0.03 per proposal
- **Claude Haiku 4.5**: ~$0.001-0.005 per proposal

Example: 100 proposals with Sonnet = ~$1-3

## Support

- **Issues**: Report bugs on GitHub
- **Questions**: Check DEVELOPMENT.md
- **Privacy**: See PRIVACY_POLICY.md

## Tips for Best Results

1. **Fill out your profile completely** - better profiles = better proposals
2. **Choose the right template** - Web Dev for coding jobs, Design for design jobs, etc.
3. **Adjust tone based on client** - Professional for corporate, Casual for startups
4. **Keep it concise** - Medium length usually works best
5. **Track everything** - Update statuses to learn what works

---

**You're all set!** Start generating proposals and winning jobs. 🚀
