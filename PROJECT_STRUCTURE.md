# ProposalPilot - Project Structure

```
proposal_pilot/
│
├── 📄 Configuration Files
│   ├── package.json              # NPM dependencies and scripts
│   ├── manifest.json             # Chrome Extension manifest v3
│   ├── vite.config.js            # Vite build configuration
│   ├── tailwind.config.js        # Tailwind CSS configuration
│   ├── postcss.config.js         # PostCSS configuration
│   ├── .gitignore                # Git ignore rules
│   └── LICENSE                   # MIT License
│
├── 📚 Documentation
│   ├── README.md                 # Main documentation
│   ├── QUICK_START.md            # Quick setup guide
│   ├── DEVELOPMENT.md            # Development guide
│   ├── PRIVACY_POLICY.md         # Privacy policy for Chrome Store
│   ├── PROPOSAL_PILOT_PLAN.md    # Original project plan
│   └── PROJECT_STRUCTURE.md      # This file
│
├── 🔧 Background (Service Worker)
│   └── background/
│       └── service-worker.js     # Background script: API calls, storage, message routing
│
├── 📝 Content Scripts (Upwork Integration)
│   └── content/
│       ├── content.js            # Injected into Upwork pages: parsing, button injection
│       └── content.css           # Styles for injected UI elements
│
├── 🎨 Side Panel (Main UI)
│   └── sidepanel/
│       ├── index.html            # Side panel HTML entry point
│       ├── index.jsx             # React entry point
│       ├── App.jsx               # Main React app with tab navigation
│       │
│       ├── components/           # React Components
│       │   ├── GenerateTab.jsx   # Main generation interface
│       │   ├── HistoryTab.jsx    # Proposal history & tracking
│       │   ├── TemplatesTab.jsx  # Template management (default + custom)
│       │   ├── StatsTab.jsx      # Analytics & conversion rates
│       │   └── SettingsTab.jsx   # Profile & API settings
│       │
│       └── styles/
│           └── tailwind.css      # Tailwind styles + custom CSS
│
├── 🎯 Popup (Extension Icon)
│   └── popup/
│       ├── popup.html            # Minimal popup UI
│       └── popup.js              # Opens side panel
│
├── 🛠️ Utilities
│   └── utils/
│       ├── api.js                # Claude API wrapper + rate limiter
│       ├── storage.js            # Chrome storage wrapper (CRUD operations)
│       ├── parser.js             # Upwork page parser (job data extraction)
│       ├── templates.js          # Default proposal templates
│       └── prompts.js            # AI prompt building logic
│
├── 🖼️ Icons
│   └── icons/
│       ├── icon16.png            # 16x16 extension icon
│       ├── icon48.png            # 48x48 extension icon
│       ├── icon128.png           # 128x128 extension icon
│       ├── README.md             # Icon instructions
│       └── generate_icons.sh    # Icon generation script (ImageMagick)
│
├── 📦 Public Assets
│   └── public/
│       └── icon.svg              # Source SVG icon
│
└── 🔨 Scripts
    └── scripts/
        ├── build-extension.sh    # Build script for extension
        └── create-icons.js       # Node.js icon generator (requires sharp)
```

## Key Files Explained

### Extension Core

- **manifest.json**: Chrome extension configuration
  - Permissions: storage, sidePanel, activeTab
  - Content scripts for Upwork pages
  - Background service worker
  - Side panel configuration

### Background Service Worker

- **background/service-worker.js**:
  - Handles all Claude API calls (content scripts can't due to CORS)
  - Manages chrome.storage operations
  - Implements rate limiting (10 requests/min)
  - Routes messages between content script, side panel, and popup

### Content Script

- **content/content.js**:
  - Runs on Upwork job pages
  - Parses job posting data from DOM
  - Injects "Generate with AI" button
  - Listens for INSERT_PROPOSAL messages
  - Handles SPA navigation (re-injects button)

### Side Panel Components

1. **GenerateTab.jsx**: Main proposal generation interface
   - Template selection
   - Tone/length controls
   - Generate/Copy/Insert/Save actions
   - Shows current job data

2. **HistoryTab.jsx**: Proposal history management
   - List all generated proposals
   - Filter by status (Sent, Interview, Hired, etc.)
   - Search functionality
   - Update proposal statuses

3. **TemplatesTab.jsx**: Template management
   - View default templates
   - Create/edit/delete custom templates
   - Add custom instructions and examples

4. **StatsTab.jsx**: Analytics dashboard
   - Total proposals generated
   - Conversion rates (Sent → Interview → Hired)
   - Template performance comparison
   - Visual progress bars

5. **SettingsTab.jsx**: Configuration
   - Anthropic API key input
   - Model selection (Sonnet/Haiku)
   - Freelancer profile (name, skills, experience)
   - Default generation preferences

### Utilities

- **api.js**: Claude API integration
  - `ClaudeAPI` class for API calls
  - `RateLimiter` class to prevent abuse
  - Error handling

- **storage.js**: Chrome storage abstraction
  - Profile management
  - Settings CRUD
  - History operations
  - Template management
  - Stats calculation

- **parser.js**: Upwork page parsing
  - Multi-strategy selector approach (resilient to DOM changes)
  - Extracts: title, description, skills, budget, client info, questions
  - Finds proposal textarea for insertion

- **templates.js**: Default templates
  - General, Web Dev, Mobile, Design, Data/Scraping, Writing
  - Each template has specific AI instructions

- **prompts.js**: AI prompt building
  - `buildSystemPrompt()`: Creates system prompt with rules + template
  - `buildUserPrompt()`: Creates user prompt with job data + profile

## Data Flow

### Generating a Proposal

```
1. User clicks "Generate" button on Upwork page
   ↓
2. content.js parses job data from DOM
   ↓
3. Job data sent to background via chrome.runtime.sendMessage
   ↓
4. background/service-worker.js:
   - Gets settings & profile from storage
   - Builds prompts using utils/prompts.js
   - Calls Claude API via utils/api.js
   - Returns generated proposal
   ↓
5. Side panel displays result
   ↓
6. User can:
   - Copy to clipboard
   - Insert into Upwork field (sends message to content.js)
   - Save to history (stored in chrome.storage.local)
```

### Storage Structure

Chrome's local storage contains:

```javascript
{
  user_profile: {
    name: string,
    skills: string[],
    experienceSummary: string,
    portfolioHighlights: string,
    yearsOfExperience: string,
    hourlyRate: string
  },

  settings: {
    apiKey: string,
    model: 'claude-sonnet-4-20250514' | 'claude-haiku-4-5-20251001',
    defaultTone: 'professional' | 'casual' | 'confident',
    defaultLength: 'short' | 'medium' | 'long',
    defaultTemplate: string,
    language: string
  },

  proposal_history: Array<{
    id: string,
    timestamp: string,
    jobTitle: string,
    jobUrl: string,
    proposalText: string,
    template: string,
    tone: string,
    length: string,
    status: 'generated' | 'sent' | 'interview' | 'hired' | 'no_response'
  }>,

  custom_templates: Array<{
    id: string,
    name: string,
    description: string,
    instructions: string,
    examples?: string,
    createdAt: string
  }>,

  stats: {
    totalGenerated: number,
    sent: number,
    interviews: number,
    hired: number,
    noResponse: number,
    sentToInterviewRate: number,
    interviewToHiredRate: number,
    byTemplate: { [templateId]: { total: number, hired: number } }
  }
}
```

## Build Process

1. **npm run build** triggers Vite
2. Vite:
   - Compiles React (sidepanel) to JavaScript
   - Bundles background script
   - Bundles content script
   - Processes Tailwind CSS
   - Outputs to `dist/` folder
3. **scripts/build-extension.sh**:
   - Runs npm build
   - Copies manifest.json to dist/
   - Copies icons/ to dist/
   - Ready to load in Chrome

## Development Workflow

1. Make changes to source files
2. Run `npm run build`
3. Reload extension in Chrome (`chrome://extensions/`)
4. Test on Upwork job pages
5. Check console logs:
   - Background: Inspect service worker
   - Content: DevTools on Upwork page
   - Side panel: Right-click → Inspect

## Testing Checklist

- [ ] Extension loads without errors
- [ ] Button appears on Upwork job pages
- [ ] Job data parses correctly
- [ ] Proposal generation works
- [ ] Copy/Insert/Save functions work
- [ ] History saves and filters
- [ ] Stats calculate correctly
- [ ] Custom templates work
- [ ] Settings persist

## Security Notes

- API key stored in chrome.storage.local (encrypted by Chrome)
- No server-side storage
- All communication: Browser ↔ Anthropic API only
- No tracking or analytics
- Open source for transparency
