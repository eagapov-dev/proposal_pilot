# ProposalPilot — Chrome Extension для генерации Upwork Proposals

## Анализ конкурентов

| Продукт | Цена | Что делает | Слабости |
|---------|------|------------|----------|
| **Upwex** | $5-32/мес | Job rating, proposals, Q&A, Pipedrive CRM | Дорого для начинающих, нет бесплатного плана, только Pipedrive |
| **Proposal Genie** | $5-10/мес | Генерация proposals через веб-приложение | Не extension — нужно копипастить, нет истории |
| **Proposal Copycat** | ? | Учится на твоих успешных proposals | Узкий функционал |
| **Бесплатные extensions** | $0 | Базовая генерация через OpenAI | Нужен свой API ключ, нет шаблонов, нет истории |

### Наше преимущество
1. **Бесплатный тариф** (5 proposals/мес) — ни у кого нормального бесплатного нет
2. **Chrome extension** с панелью прямо на странице Upwork — не нужно копипастить
3. **Шаблоны под типы проектов** — web dev, mobile, design, writing и т.д.
4. **История + трекинг** — видишь какие proposals привели к найму
5. **Claude API** — качество генерации выше среднего GPT-3.5 бота

---

## Архитектура MVP

```
┌─────────────────────────────────────┐
│         Chrome Extension            │
│  ┌──────────┐  ┌─────────────────┐  │
│  │ Content   │  │ Popup/Side      │  │
│  │ Script    │  │ Panel (React)   │  │
│  │ (scrapes  │  │ - Generate UI   │  │
│  │  job post)│  │ - History       │  │
│  │           │  │ - Templates     │  │
│  │           │  │ - Settings      │  │
│  └─────┬─────┘  └──────┬──────────┘  │
│        │               │             │
│  ┌─────┴───────────────┴──────────┐  │
│  │    Background Service Worker   │  │
│  │    - Claude API calls          │  │
│  │    - Chrome Storage API        │  │
│  │    - Rate limiting             │  │
│  └────────────────────────────────┘  │
└─────────────────────────────────────┘
```

**Нет backend'а в MVP.** Всё работает локально:
- Claude API вызывается из background script
- Данные хранятся в `chrome.storage.local` (история, шаблоны, настройки)
- API ключ пользователя хранится в `chrome.storage.local` (зашифрованный)

---

## Фичи MVP (v1.0)

### F1: Автоматический парсинг вакансии

Content script на страницах `upwork.com/jobs/*` и `upwork.com/ab/proposals/job/*/apply`:

Парсить со страницы вакансии:
- Job title
- Job description (полный текст)
- Required skills (теги)
- Budget (fixed/hourly, range)
- Client info (location, hire rate, total spent, reviews)
- Job type (one-time, ongoing, complex)
- Experience level (Entry, Intermediate, Expert)
- Client's questions (если есть)

### F2: Генерация proposal через Claude API

**Системный промпт (хранится в extension, не показывается пользователю):**
```
You are an expert Upwork proposal writer. Generate a compelling, personalized
proposal based on the job posting and freelancer's profile.

Rules:
- Be specific to THIS job, reference details from the description
- Keep it concise (150-250 words unless specified otherwise)
- Start with a hook that shows you understood the problem
- Include 1-2 relevant experience examples
- End with a clear call to action
- Sound human, not AI-generated
- Don't use clichés like "I'm the perfect fit" or "I'd love to help"
- Match the client's tone (formal/casual)
```

**User prompt (собирается автоматически):**
```
JOB POSTING:
Title: {title}
Description: {description}
Skills: {skills}
Budget: {budget}
Client: {client_info}

MY PROFILE:
{user_profile_from_settings}

TEMPLATE STYLE: {selected_template}
TONE: {selected_tone}
LENGTH: {selected_length}

Generate a proposal for this job.
```

**UI на странице Upwork (content script injected):**
- Кнопка "✨ Generate Proposal" рядом с полем ввода proposal
- При клике: открывается side panel с:
  - Выбор шаблона (General, Web Dev, Mobile, Design, Data/Scraping, Writing)
  - Выбор тона (Professional, Casual, Confident)
  - Выбор длины (Short ~100 words, Medium ~200, Long ~300)
  - Кнопка "Generate"
  - Результат с кнопками: "Copy", "Insert into field", "Regenerate", "Edit"
  - Кнопка "Save to History"

### F3: Профиль пользователя (настройки)

Popup extension → Settings tab:

```
Freelancer Profile:
- Name
- Primary skills (tags)
- Experience summary (textarea, 2-3 предложения)
- Key projects/portfolio highlights (textarea)
- Years of experience
- Hourly rate

API Settings:
- Anthropic API Key (masked input)
- Model selection: claude-sonnet-4-20250514 (default) / claude-haiku-4-5-20251001 (cheaper)

Generation Settings:
- Default tone
- Default length
- Default template
- Language (English / другие)
```

Хранение: `chrome.storage.local`

### F4: Шаблоны proposals

Предустановленные шаблоны (хранятся в коде extension):

**General:**
- Универсальный, подходит для любой вакансии

**Web Development:**
- Акцент на технический стек, архитектуру, performance
- Упоминает testing, CI/CD, clean code

**Mobile Development:**
- Акцент на платформы, UI/UX, app store experience

**Data & Scraping:**
- Акцент на надёжность, rate limiting, data cleaning, delivery format

**Design:**
- Акцент на process, iterations, user research

**Writing/Content:**
- Акцент на research, SEO, tone of voice

Пользователь может создавать свои шаблоны:
- Название
- Дополнительные инструкции для AI (textarea)
- Примеры успешных proposals (textarea, optional)

### F5: История proposals

Tab "History" в popup/side panel:

Список сохранённых proposals:
- Job title (ссылка на вакансию)
- Дата генерации
- Шаблон/тон
- Текст proposal (expandable)
- Статус: Generated / Sent / Got Interview / Hired / No Response
- Возможность менять статус вручную

Фильтры: по статусу, по дате
Поиск по тексту

Хранение: `chrome.storage.local` (лимит ~5MB, хватит на ~1000+ proposals)

### F6: Базовая аналитика

Tab "Stats" в popup:
- Всего proposals сгенерировано
- Всего отправлено
- Конверсия: Sent → Interview (%)
- Конверсия: Interview → Hired (%)
- Лучший шаблон (по конверсии)
- Средний response rate по тону/длине

---

## Монетизация

### Вариант A: Freemium (API ключ пользователя)
- Бесплатно: пользователь вводит свой Anthropic API key, платит за токены сам
- Платно ($7/мес): наш API key, без лимитов, + premium шаблоны, + analytics
- Плюс: нет расходов на API для бесплатных
- Минус: порог входа для бесплатных (нужен API key)

### Вариант B: Freemium (наш API)
- Бесплатно: 5 proposals/месяц (наш API key, мы платим ~$0.01-0.03 за proposal)
- Pro $5/мес: 100 proposals/мес + все фичи
- Unlimited $12/мес: безлимит + priority generation
- Плюс: нулевой порог входа
- Минус: расходы на API для бесплатных (~$1.50/мес на 50 бесплатных юзеров)

### Рекомендация: Вариант A для старта
Нулевые расходы, быстрый запуск. Когда будет backend — переходить на Вариант B.

Для оплаты Pro: Lemon Squeezy (license key, проверяется в extension)

---

## Техническая реализация

### Структура проекта

```
proposal-pilot/
├── manifest.json              # Chrome Extension manifest v3
├── background/
│   └── service-worker.js      # Background script: API calls, storage
├── content/
│   ├── content.js             # Content script: DOM manipulation on Upwork
│   └── content.css            # Styles for injected UI
├── sidepanel/
│   ├── index.html             # Side panel HTML
│   ├── index.jsx              # React entry point
│   ├── components/
│   │   ├── GenerateTab.jsx    # Main generation UI
│   │   ├── HistoryTab.jsx     # Proposals history
│   │   ├── TemplatesTab.jsx   # Template management
│   │   ├── StatsTab.jsx       # Analytics
│   │   └── SettingsTab.jsx    # Profile & API settings
│   └── styles/
│       └── tailwind.css
├── popup/
│   ├── popup.html             # Minimal popup (opens side panel)
│   └── popup.js
├── utils/
│   ├── api.js                 # Claude API wrapper
│   ├── storage.js             # Chrome storage wrapper
│   ├── parser.js              # Upwork page parser
│   ├── templates.js           # Default templates
│   └── prompts.js             # Prompt builder
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── package.json
├── vite.config.js             # Build config
├── tailwind.config.js
└── README.md
```

### manifest.json

```json
{
  "manifest_version": 3,
  "name": "ProposalPilot — AI Proposal Generator for Upwork",
  "version": "1.0.0",
  "description": "Generate winning Upwork proposals with AI. Save time, win more jobs.",
  "permissions": [
    "storage",
    "sidePanel",
    "activeTab"
  ],
  "host_permissions": [
    "https://www.upwork.com/*",
    "https://api.anthropic.com/*"
  ],
  "background": {
    "service_worker": "background/service-worker.js"
  },
  "content_scripts": [
    {
      "matches": ["https://www.upwork.com/jobs/*", "https://www.upwork.com/ab/proposals/job/*/apply*"],
      "js": ["content/content.js"],
      "css": ["content/content.css"]
    }
  ],
  "side_panel": {
    "default_path": "sidepanel/index.html"
  },
  "action": {
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    },
    "default_title": "ProposalPilot"
  },
  "icons": {
    "16": "icons/icon16.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  }
}
```

### Ключевые файлы

**background/service-worker.js:**
```javascript
// 1. Слушает сообщения от content script и side panel
// 2. Делает запросы к Claude API (нельзя из content script — CORS)
// 3. Управляет chrome.storage
// 4. Rate limiting (max 10 requests/min)
// 5. Открывает side panel при клике на кнопку в content script

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch(message.type) {
    case 'GENERATE_PROPOSAL':
      // message.data = { jobData, profile, template, tone, length }
      // Собрать промпт, вызвать Claude API, вернуть результат
      break;
    case 'SAVE_PROPOSAL':
      // Сохранить в chrome.storage.local
      break;
    case 'GET_HISTORY':
      // Получить историю из storage
      break;
    case 'OPEN_SIDEPANEL':
      // chrome.sidePanel.open({ tabId: sender.tab.id })
      break;
  }
});
```

**content/content.js:**
```javascript
// 1. Определяет тип страницы (job view / proposal submit)
// 2. Парсит данные вакансии из DOM
// 3. Инжектит кнопку "✨ Generate Proposal"
// 4. При клике — отправляет сообщение в background → opens side panel
// 5. Слушает сообщение 'INSERT_PROPOSAL' → вставляет текст в поле ввода

// Парсинг:
function parseJobPosting() {
  return {
    title: document.querySelector('[data-test="job-title"]')?.textContent?.trim(),
    description: document.querySelector('[data-test="job-description"]')?.textContent?.trim(),
    // ... другие поля
    // Селекторы нужно будет уточнить на реальной странице Upwork
  };
}
```

**utils/api.js:**
```javascript
// Обёртка над Claude API
async function generateProposal({ jobData, profile, template, tone, length, apiKey }) {
  const systemPrompt = buildSystemPrompt(template);
  const userPrompt = buildUserPrompt(jobData, profile, tone, length);

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }]
    })
  });

  const data = await response.json();
  return data.content[0].text;
}
```

**utils/storage.js:**
```javascript
// Обёртка над chrome.storage.local
const Storage = {
  async getProfile() { ... },
  async saveProfile(profile) { ... },
  async getHistory() { ... },
  async addToHistory(proposal) { ... },
  async updateProposalStatus(id, status) { ... },
  async getTemplates() { ... },
  async saveTemplate(template) { ... },
  async getSettings() { ... },
  async saveSettings(settings) { ... },
  async getStats() { ... },
};
```

---

## План разработки

### Неделя 1: Ядро extension

**День 1-2: Скелет проекта**
- Инициализация проекта (Vite + React + Tailwind)
- manifest.json
- Background service worker (базовый message router)
- Content script (определение страницы Upwork, парсинг job posting)
- Тестирование парсинга на реальных страницах Upwork

**День 3-4: Claude API интеграция**
- utils/api.js — вызов Claude API из background script
- utils/prompts.js — system prompt + user prompt builder
- Все 6 дефолтных шаблонов
- Settings page — ввод API ключа и профиля
- Тестирование генерации

**День 5: Side panel UI**
- React side panel с табами (Generate, History, Templates, Stats, Settings)
- GenerateTab — выбор шаблона/тона/длины, кнопка Generate, отображение результата
- Кнопки Copy / Insert / Regenerate / Save

### Неделя 2: Фичи + polish

**День 6-7: История и трекинг**
- HistoryTab — список proposals, поиск, фильтры
- Статусы: Generated → Sent → Interview → Hired / No Response
- Изменение статуса по клику

**День 8: Кастомные шаблоны**
- TemplatesTab — CRUD для пользовательских шаблонов
- Поле "Example successful proposals" для обучения AI

**День 9: Аналитика**
- StatsTab — подсчёт конверсий, лучший шаблон, графики
- Простые bar charts на CSS (без библиотек)

**День 10: Полировка**
- Иконки (сгенерировать или нарисовать)
- Onboarding flow (первый запуск → ввод API ключа → заполнение профиля)
- Error handling (нет API ключа, API error, rate limit)
- Loading states, анимации

### Неделя 3: Релиз

**День 11-12: Тестирование**
- Тест на разных типах вакансий Upwork
- Тест edge cases (нет описания, очень длинное описание, вакансия на другом языке)
- Проверка парсинга (Upwork может менять DOM)
- Проверка chrome.storage лимитов

**День 13: Chrome Web Store**
- Скриншоты для store listing
- Описание, privacy policy
- Подача на review (занимает 1-5 дней)

**День 14: Маркетинг запуск**
- Пост на r/Upwork, r/freelance
- Пост на Indie Hackers
- Twitter/X пост с демо видео
- Dev.to статья "How I built an AI proposal generator for Upwork"

---

## Chrome Web Store listing

**Название:** ProposalPilot — AI Proposal Generator for Upwork

**Короткое описание:** Generate winning Upwork proposals in seconds with AI. Templates for different project types, proposal history, and conversion tracking.

**Категория:** Productivity

**Ценообразование:** Free (user provides own API key)

---

## Будущие версии (после MVP)

### v1.1 (через 2-4 недели после запуска):
- Ответы на client questions (Q&A generation)
- **Client & Job Analysis** — комплексная оценка клиента и вакансии:
  - Client Score (0-100) на основе hire rate, total spent, reviews, payment verified
  - Red Flags Detection — автопредупреждения (unpaid test, $0 spent, низкий hire rate, unverified payment, нереальный бюджет, работа вне Upwork и т.д.)
  - Win Probability — оценка шансов на найм (skills match, rate vs budget, competition level)
  - UI: таб "Job Analysis" с карточкой клиента, red/green flags, рекомендация Apply/Skip
- Улучшение промптов на основе фидбека

### v1.2 (Backend + Freemium):
- Laravel backend для auth + API proxy + usage tracking
- Собственный API ключ (пользователь не вводит свой)
- Stripe/Lemon Squeezy подписки
- Free: 5 proposals/мес, Pro: $5/мес (100), Unlimited: $12/мес

### v2.0:
- Автоматический парсинг профиля Upwork (вместо ручного заполнения)
- Multi-language proposals
- A/B тестирование proposals
- Интеграция с CRM (HubSpot, Pipedrive)
- Firefox extension

---

## Важные технические заметки

1. **Upwork может менять DOM** — парсер должен быть resilient. Использовать несколько стратегий поиска элементов (data-test атрибуты, aria labels, структура DOM). Логировать ошибки парсинга.

2. **Claude API из браузера** — нужен заголовок `anthropic-dangerous-direct-browser-access: true`. Это работает, но Anthropic рекомендует для production использовать backend proxy.

3. **chrome.storage.local** имеет лимит 10MB (можно запросить `unlimitedStorage` permission). Для ~1000 proposals с метаданными хватит ~2-3MB.

4. **Chrome Web Store review** — может занять 1-5 рабочих дней. Privacy policy обязательна. Нужно объяснить зачем нужен доступ к upwork.com.

5. **Rate limiting** — ограничить до 10 генераций в минуту чтобы не перегружать API и не получить бан.

6. **Не хранить API ключ в открытом виде** — использовать простое шифрование или хотя бы chrome.storage (не localStorage).
