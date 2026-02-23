# 🎨 Промпты для генерации иконок ProposalPilot

## Основные требования к иконке

- **Размеры**: 512x512px (потом ресайз до 128x128, 48x48, 16x16)
- **Формат**: PNG с прозрачным фоном
- **Цвета**: Purple gradient (#667eea → #764ba2)
- **Стиль**: Современный, чистый, профессиональный
- **Читаемость**: Должна хорошо смотреться в маленьком размере

---

## 🌟 РЕКОМЕНДУЕМЫЙ ПРОМПТ (Вариант 1)

```
A minimalist app icon for a Chrome extension called "ProposalPilot".
Modern flat design. Purple gradient background from #667eea to #764ba2.
White sparkle/star symbol combined with a document/paper icon in the center.
Clean, simple, professional. Perfect square icon with slightly rounded corners.
No text. High contrast. Suitable for 16x16 to 128x128 sizes.
Style: flat design, minimalist, modern UI/UX
```

**Для чего:** Простая, узнаваемая иконка со звездой (AI) и документом (proposal)

---

## ✨ Вариант 2: Magic Wand + Document

```
Chrome extension icon design. Purple to violet gradient background (#667eea to #764ba2).
White magic wand with sparkles touching a document/paper sheet icon.
Minimalist flat design, clean lines, high contrast.
Perfect square 512x512px. Rounded corners (20% radius).
Professional, modern, suitable for small sizes (16px-128px).
No text, no shadows, no 3D effects.
Style: Material Design, flat illustration
```

**Для чего:** "Магическая палочка" символизирует AI, документ - proposals

---

## 🤖 Вариант 3: AI Brain + Pen

```
App icon for AI writing assistant.
Purple gradient circular background (#667eea to #764ba2).
White minimalist icon: AI chip/brain symbol combined with a fountain pen.
Flat design, geometric shapes, clean and modern.
Square icon 512x512px with soft rounded corners.
High contrast white on purple gradient.
No text, no realistic details, pure minimalist style.
Perfect for 16x16 scaling.
```

**Для чего:** AI (чип/мозг) + письмо (перо) = AI написание текстов

---

## 📝 Вариант 4: Sparkle + Checklist

```
Minimal Chrome extension icon.
Purple to indigo gradient background (hex: 667eea to 764ba2).
White outlined icons: large sparkle/star overlapping a checklist with checkmarks.
Flat design, 2D, vector style, clean lines.
512x512 pixels, rounded square (border-radius 15%).
High contrast, optimized for small sizes.
No shadows, no gradients on icons (solid white only).
Style: iOS app icon, minimalist, modern
```

**Для чего:** Звезда (AI генерация) + чеклист (proposals/задачи)

---

## 💡 Вариант 5: Lightning + Document Stack

```
Professional app icon design.
Background: smooth purple to violet gradient (#667eea → #764ba2).
Center icon: white lightning bolt symbol next to stacked document pages.
Ultra minimalist, flat design, geometric shapes only.
512x512px perfect square, rounded corners (12px radius).
High legibility at 16px size.
No text, no texture, pure flat colors (white + gradient).
Design style: Google Material Design
```

**Для чего:** Молния (скорость AI) + стопка документов (много proposals)

---

## 🎯 Вариант 6: Robot Head + Quote

```
Chrome extension app icon.
Purple gradient circular badge (#667eea to #764ba2).
White minimalist robot head icon with a speech bubble/quote mark.
Flat vector design, clean geometric shapes.
512x512 pixels, square with rounded corners.
Optimized for scaling down to 16x16.
No text, no shadows, solid white icon on gradient.
Style: modern, friendly, professional
```

**Для чего:** Робот (AI) + цитата/речь (генерация текста)

---

## 🚀 Вариант 7: Rocket + Stars (Энергичный)

```
Modern app icon for productivity tool.
Vibrant purple to violet gradient background (#667eea → #764ba2).
White rocket icon launching upward with sparkle stars trail.
Minimalist flat design, simple shapes, high contrast.
512x512px square icon, slightly rounded corners (10%).
Clean, professional, energetic vibe.
No text, no 3D effects, pure flat illustration.
Optimized for 16px to 128px display sizes.
```

**Для чего:** Ракета (запуск карьеры) + звезды (AI магия)

---

## 📊 Вариант 8: Graph Up + AI Chip

```
Professional Chrome extension icon.
Purple gradient background from #667eea (top) to #764ba2 (bottom).
White icon: upward trending arrow/graph combined with AI circuit pattern.
Flat design, minimalist, geometric, clean lines.
512x512 pixels perfect square, rounded corners (15px).
High contrast for small size visibility (16px-128px).
No text, no shadows, no gradients on icon elements.
Style: clean, modern, business professional
```

**Для чего:** График роста (успех) + AI чип (технология)

---

## 🎨 Дополнительные промпты для разных стилей

### Gradient Style (с градиентом на иконке)
```
App icon with purple gradient background (#667eea to #764ba2).
Icon: sparkle/star shape with gradient from yellow to white.
Flat design, glowing effect, modern.
512x512px, rounded square.
```

### 3D Soft Style (мягкий 3D)
```
Soft 3D app icon design.
Purple gradient background.
Puffy, rounded 3D sparkle and document icons in white.
Subtle shadows, soft lighting.
Playful but professional.
512x512px.
Style: Claymorphism, soft 3D
```

### Outline Style (контурный)
```
Minimalist outline icon design.
Purple gradient circular background.
White outline icons: star + document, thin lines (3px).
Negative space, clean, modern.
512x512px.
Style: line art, minimalist
```

---

## 🛠 Как использовать эти промпты

### Для Midjourney:
```
/imagine [промпт выше] --ar 1:1 --v 6 --style raw
```

### Для DALL-E 3 (ChatGPT):
```
Просто вставь промпт как есть
```

### Для Stable Diffusion:
```
[промпт], app icon design, flat design, minimalist,
high quality, 4k, vector art, clean, professional
Negative prompt: text, letters, words, 3D, realistic, photo, blurry
```

### Для Leonardo AI:
```
[промпт], vector art style, flat design, UI/UX icon
Model: Leonardo Diffusion XL
```

---

## 📐 После генерации

1. **Скачай в максимальном качестве** (желательно PNG)

2. **Удали фон** (если нужно):
   - remove.bg
   - Photoshop
   - GIMP

3. **Ресайз до нужных размеров**:
   ```bash
   # Используя ImageMagick
   magick icon512.png -resize 128x128 icon128.png
   magick icon512.png -resize 48x48 icon48.png
   magick icon512.png -resize 16x16 icon16.png
   ```

4. **Или используй онлайн**:
   - https://realfavicongenerator.net/
   - https://www.iloveimg.com/resize-image

5. **Замени placeholder иконки**:
   ```bash
   cp icon16.png icons/icon16.png
   cp icon48.png icons/icon48.png
   cp icon128.png icons/icon128.png
   ```

---

## ✅ Чеклист качества иконки

- [ ] Хорошо видна в размере 16x16
- [ ] Использует фирменные цвета (#667eea, #764ba2)
- [ ] Простая и узнаваемая
- [ ] Без текста
- [ ] Высокий контраст
- [ ] PNG с прозрачным фоном (или градиент)
- [ ] Квадратная форма (1:1)
- [ ] Профессиональный вид

---

## 💡 Советы

1. **Начни с Варианта 1** (самый универсальный)
2. **Сгенерируй 3-4 варианта** и выбери лучший
3. **Проверь в маленьком размере** - уменьши до 16x16 и посмотри
4. **Используй простые формы** - сложные детали теряются
5. **Высокий контраст** - белое на фиолетовом работает лучше всего

---

## 🎯 Мой топ рекомендаций

1. **Вариант 1** - Sparkle + Document (универсальный)
2. **Вариант 2** - Magic Wand (понятная метафора)
3. **Вариант 5** - Lightning + Stack (энергичный)

Попробуй эти три первыми! 🚀
