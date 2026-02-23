# Development Guide

## Quick Start

1. **Install Dependencies**

```bash
npm install
```

2. **Build the Extension**

```bash
npm run build
# or use the script
./scripts/build-extension.sh
```

3. **Load in Chrome**

   - Navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked"
   - Select the `dist` folder from this project

4. **Set Up API Key**
   - Click the extension icon in Chrome
   - Go to Settings tab
   - Enter your Anthropic API key from https://console.anthropic.com/settings/keys
   - Fill out your freelancer profile

## Development Workflow

### Making Changes

The extension uses Vite for building. After making changes:

```bash
npm run build
```

Then reload the extension in Chrome:

- Go to `chrome://extensions/`
- Click the reload icon on the ProposalPilot extension

### File Structure

```
proposal_pilot/
├── manifest.json           # Extension configuration
├── background/
│   └── service-worker.js  # Background process (API calls)
├── content/
│   ├── content.js         # Injected into Upwork pages
│   └── content.css        # Styles for injected UI
├── sidepanel/
│   ├── App.jsx           # Main React app
│   ├── components/       # UI components
│   │   ├── GenerateTab.jsx
│   │   ├── HistoryTab.jsx
│   │   ├── TemplatesTab.jsx
│   │   ├── StatsTab.jsx
│   │   └── SettingsTab.jsx
│   └── styles/
│       └── tailwind.css
├── popup/
│   ├── popup.html
│   └── popup.js
└── utils/
    ├── api.js            # Claude API integration
    ├── storage.js        # Chrome storage wrapper
    ├── parser.js         # Upwork page parsing
    ├── templates.js      # Proposal templates
    └── prompts.js        # AI prompt building
```

### Key Components

#### Background Service Worker

- Located in `background/service-worker.js`
- Handles all API calls to Claude
- Manages chrome.storage operations
- Implements rate limiting

#### Content Script

- Located in `content/content.js`
- Runs on Upwork pages
- Parses job postings
- Injects the "Generate" button
- Inserts generated proposals into textarea

#### Side Panel

- React-based UI
- Main interface for the extension
- Tabs: Generate, History, Templates, Stats, Settings

### Making Code Changes

#### Adding a New Template

1. Edit `utils/templates.js`
2. Add new template to `DEFAULT_TEMPLATES` object
3. Rebuild and reload extension

#### Modifying Prompts

1. Edit `utils/prompts.js`
2. Modify `buildSystemPrompt()` or `buildUserPrompt()`
3. Test with different job types

#### Updating UI

1. Edit components in `sidepanel/components/`
2. Uses Tailwind CSS for styling
3. Rebuild to see changes

#### Changing Upwork Parser

1. Edit `utils/parser.js`
2. Update selectors in `this.selectors` object
3. Test on real Upwork pages (selectors may change!)

## Testing

### Manual Testing Checklist

1. **Installation**

   - [ ] Extension loads without errors
   - [ ] Icons appear correctly
   - [ ] Popup opens

2. **Settings**

   - [ ] Can save API key
   - [ ] Can save profile
   - [ ] Settings persist after reload

3. **Job Parsing**

   - [ ] Button appears on Upwork job pages
   - [ ] Job data is parsed correctly
   - [ ] Works on different job types

4. **Generation**

   - [ ] Proposal generates successfully
   - [ ] Different templates work
   - [ ] Tone/length variations work
   - [ ] Copy button works
   - [ ] Insert button works

5. **History**

   - [ ] Proposals save to history
   - [ ] Status updates work
   - [ ] Search/filter works

6. **Templates**

   - [ ] Can create custom templates
   - [ ] Can edit/delete templates
   - [ ] Custom templates persist

7. **Stats**
   - [ ] Stats calculate correctly
   - [ ] Conversion rates update

### Debugging

#### View Console Logs

- **Background Worker**: `chrome://extensions/` → ProposalPilot → "Inspect views: service worker"
- **Content Script**: Open DevTools on Upwork page → Console
- **Side Panel**: Right-click side panel → Inspect

#### Common Issues

**Button doesn't appear:**

- Check console for errors
- Verify you're on a job page URL
- Upwork may have changed their HTML structure

**API errors:**

- Check API key is correct
- Verify Anthropic account has credits
- Check rate limiting (max 10/min)

**Build errors:**

- Delete `node_modules` and `dist`, reinstall
- Check Node version (v18+ recommended)

## Building for Production

### Before Publishing

1. **Update Icons**

   - Replace placeholder icons in `/icons`
   - Use 16x16, 48x48, 128x128 PNG files
   - Consider using a design tool or AI to generate

2. **Update manifest.json**

   - Set correct version number
   - Update description if needed
   - Ensure permissions are minimal

3. **Test Thoroughly**

   - Test on multiple job types
   - Test all features
   - Check for console errors

4. **Create ZIP for Chrome Web Store**

```bash
cd dist
zip -r ../proposal-pilot.zip .
```

### Chrome Web Store Submission

1. Create developer account ($5 one-time fee)
2. Prepare store listing:
   - Screenshots (1280x800 or 640x400)
   - Promotional images
   - Description
   - Privacy policy (required!)
3. Upload ZIP file
4. Wait for review (1-5 days typically)

## Privacy Policy

You'll need a privacy policy for the Chrome Web Store. Template:

```
ProposalPilot Privacy Policy

Data Collection:
- We do NOT collect any user data
- Your API key is stored locally in Chrome's secure storage
- Proposal history is stored locally on your device
- No analytics or tracking

Third-Party Services:
- Anthropic API: When you generate proposals, your job data and profile
  are sent to Anthropic's API. See Anthropic's privacy policy.

Data Sharing:
- We do not share any data with third parties
- We do not have access to your data

Contact: [your email]
```

## Tips

- Use `console.log()` liberally while debugging
- Test on real Upwork job pages frequently
- Upwork's DOM structure may change - parser needs maintenance
- Keep prompts under review - they can always be improved
- Monitor API costs if using your own key

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make changes and test
4. Submit pull request with description

## Resources

- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [Anthropic API Docs](https://docs.anthropic.com/)
- [React Docs](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
