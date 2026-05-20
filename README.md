# 🛡️ TruthAI — AI Fake News Detector

> Powered by Claude AI · Real-time web search · Source credibility scoring

---

## 🚀 Quick Start (3 Steps)

### Step 1 — Install dependencies
```bash
npm install
```

### Step 2 — Add your API key
```bash
# Copy the example env file
cp .env.example .env

# Open .env and paste your Anthropic API key
# Get your key at: https://console.anthropic.com/
```

Edit `.env`:
```
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxxx
PORT=3000
```

### Step 3 — Run the app
```bash
npm start
```

Then open your browser: **http://localhost:3000**

---

## 🔧 Commands

| Command | Description |
|---|---|
| `npm start` | Start the app (production) |
| `npm run dev` | Start with auto-reload (development) |

---

## ✅ Features

- 📝 **Paste text** — paste any article directly
- 🔗 **URL mode** — enter a news URL and TruthAI fetches it
- 🔍 **AI analysis** — powered by Claude claude-opus-4-5 with web search
- 📊 **Credibility score** — 0–100% score with animated gauge
- 🚩 **Red flags** — specific issues detected in the article
- ✅ **Positive signals** — credibility boosters
- ✍️ **Writing analysis** — clickbait, manipulation, grammar meters
- 🌐 **Source analysis** — domain trust, bias, transparency
- 💡 **Verification tips** — actionable reader advice

---

## 📁 Project Structure

```
TruthAI/
├── server.js          ← Express backend + Claude API
├── public/
│   └── index.html     ← Full frontend (single file)
├── .env               ← Your API key (create from .env.example)
├── .env.example       ← Template
├── package.json       ← Dependencies
└── README.md          ← This file
```

---

## 🔑 Get an Anthropic API Key

1. Go to https://console.anthropic.com/
2. Sign up / Log in
3. Go to **API Keys** → **Create Key**
4. Paste it in your `.env` file

---

Built with ❤️ using Node.js, Express, and Claude AI
