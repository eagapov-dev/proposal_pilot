# ProposalPilot

AI-powered Chrome Extension for generating winning Upwork proposals using Claude API.

## Features

- 🤖 **AI-Powered Generation**: Uses Claude 4 to generate personalized, high-quality proposals
- 📝 **Multiple Templates**: Pre-built templates for Web Dev, Mobile, Design, Data/Scraping, Writing
- 📊 **Proposal History**: Track all your proposals and their success rates
- 📈 **Analytics**: Monitor conversion rates and template performance
- ⚙️ **Customizable**: Create custom templates and adjust tone/length
- 🔒 **Privacy-First**: Your API key and data stay local

## Installation

### Development Setup

1. **Clone and Install Dependencies**

```bash
cd proposal_pilot
npm install
```

2. **Build the Extension**

```bash
npm run build
```

3. **Load in Chrome**

   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (top right)
   - Click "Load unpacked"
   - Select the `dist` folder

4. **Configure API Key**

   - Click the extension icon
   - Go to Settings tab
   - Add your [Anthropic API key](https://console.anthropic.com/settings/keys)
   - Fill in your freelancer profile

## Usage

1. **Navigate to an Upwork Job Page**

   - Go to any job posting on Upwork

2. **Generate Proposal**

   - Click the "✨ Generate with AI" button on the page
   - Or click the extension icon and open the side panel

3. **Customize Generation**

   - Select template (General, Web Dev, Mobile, etc.)
   - Choose tone (Professional, Casual, Confident)
   - Set length (Short, Medium, Long)
   - Add additional instructions if needed

4. **Use the Proposal**

   - Copy to clipboard
   - Insert directly into Upwork's proposal field
   - Save to history for tracking

5. **Track Success**
   - Update proposal status (Sent, Interview, Hired)
   - View analytics in Stats tab

## Development

### Project Structure

```
proposal-pilot/
├── background/          # Service worker (API calls, storage)
├── content/            # Content script (Upwork page integration)
├── sidepanel/          # React UI (main interface)
│   ├── components/     # React components
│   └── styles/         # Tailwind CSS
├── popup/              # Extension popup
├── utils/              # Shared utilities
│   ├── api.js          # Claude API wrapper
│   ├── storage.js      # Chrome storage wrapper
│   ├── parser.js       # Upwork page parser
│   ├── templates.js    # Default templates
│   └── prompts.js      # Prompt builder
└── manifest.json       # Extension manifest
```

### Build Commands

```bash
# Development build with watch mode
npm run dev

# Production build
npm run build

# Preview build
npm run preview
```

### Tech Stack

- **React** - UI framework
- **Tailwind CSS** - Styling
- **Vite** - Build tool
- **Chrome Extension Manifest V3**
- **Claude API** - AI generation

## Privacy & Security

- Your Anthropic API key is stored locally in Chrome's secure storage
- No data is sent to any server except Anthropic's API
- All proposal history is stored locally on your device
- Open source - audit the code yourself

## API Costs

ProposalPilot uses your own Anthropic API key. Approximate costs:

- **Claude Sonnet 4**: ~$0.01-0.03 per proposal
- **Claude Haiku 4.5**: ~$0.001-0.005 per proposal (faster, cheaper)

## Troubleshooting

### Button doesn't appear on Upwork

- Refresh the Upwork page
- Make sure you're on a job posting page (`/jobs/*` or `/ab/proposals/job/*/apply`)
- Check if Upwork changed their page structure (selectors may need updating)

### API errors

- Verify your API key is correct
- Check your Anthropic account has credits
- Make sure you're not hitting rate limits (10 requests/minute)

### Generation fails

- Ensure your profile is filled out in Settings
- Try a different template or model
- Check browser console for errors

## Roadmap

### v1.1

- [ ] Answer client questions automatically
- [ ] Job rating (should you apply?)
- [ ] Improved prompts based on feedback

### v1.2

- [ ] Backend for API proxy
- [ ] Built-in subscription (no need for own API key)
- [ ] Free tier: 5 proposals/month
- [ ] Pro tier: Unlimited proposals

### v2.0

- [ ] Auto-parse Upwork profile
- [ ] Multi-language support
- [ ] A/B testing proposals
- [ ] CRM integrations
- [ ] Firefox extension

## Contributing

Contributions welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

- Report bugs: [GitHub Issues](https://github.com/yourusername/proposal-pilot/issues)
- Feature requests: [GitHub Discussions](https://github.com/yourusername/proposal-pilot/discussions)

## Credits

Built with Claude Code by Anthropic
