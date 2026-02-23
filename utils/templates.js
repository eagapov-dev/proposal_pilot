// Default proposal templates

export const DEFAULT_TEMPLATES = {
  general: {
    id: 'general',
    name: 'General',
    description: 'Universal template suitable for any job type',
    instructions: `Write a versatile proposal that:
- Shows understanding of the client's needs
- Highlights relevant experience without being too specific to one domain
- Maintains a professional yet approachable tone
- Focuses on problem-solving approach`
  },

  webdev: {
    id: 'webdev',
    name: 'Web Development',
    description: 'Optimized for web development projects',
    instructions: `Write a web development proposal that:
- References specific technologies and frameworks mentioned in the job
- Emphasizes clean code, best practices, and testing
- Mentions performance optimization and scalability
- Shows understanding of modern web architecture
- References CI/CD, version control, and development workflow`
  },

  mobile: {
    id: 'mobile',
    name: 'Mobile Development',
    description: 'For iOS, Android, and cross-platform apps',
    instructions: `Write a mobile development proposal that:
- Highlights platform-specific expertise (iOS/Android/React Native/Flutter)
- Emphasizes UI/UX considerations for mobile
- Mentions app store submission experience
- References performance optimization for mobile devices
- Shows understanding of mobile-specific challenges (offline support, battery, etc.)`
  },

  design: {
    id: 'design',
    name: 'Design',
    description: 'For UI/UX, graphic design, and branding',
    instructions: `Write a design proposal that:
- Emphasizes the design process (research, wireframes, iterations)
- Shows understanding of user-centered design
- Mentions tools and deliverables
- References portfolio or similar past work
- Highlights collaboration and feedback incorporation`
  },

  data: {
    id: 'data',
    name: 'Data & Scraping',
    description: 'For data extraction, scraping, and processing',
    instructions: `Write a data/scraping proposal that:
- Emphasizes reliability and data quality
- Mentions handling rate limiting and anti-scraping measures
- References data cleaning and validation
- Specifies delivery format and structure
- Shows understanding of ethical scraping practices`
  },

  writing: {
    id: 'writing',
    name: 'Writing & Content',
    description: 'For copywriting, content creation, and blogging',
    instructions: `Write a content/writing proposal that:
- Shows understanding of the target audience and tone
- Emphasizes research and fact-checking
- Mentions SEO optimization if relevant
- References editorial process and revisions
- Demonstrates writing style versatility`
  }
};

export function getTemplate(templateId) {
  return DEFAULT_TEMPLATES[templateId] || DEFAULT_TEMPLATES.general;
}

export function getAllTemplates() {
  return Object.values(DEFAULT_TEMPLATES);
}
