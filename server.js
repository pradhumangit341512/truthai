require("dotenv").config();
const express = require("express");
const cors = require("cors");
const axios = require("axios");
const cheerio = require("cheerio");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

// ── Fetch article from URL ──────────────────────────────────────────
async function fetchArticle(url) {
  const { data } = await axios.get(url, {
    timeout: 12000,
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
        "Chrome/120.0.0.0 Safari/537.36",
    },
  });
  const $ = cheerio.load(data);
  $("script,style,nav,footer,header,aside,.ad,.advertisement,.sidebar").remove();
  const title =
    $("h1").first().text().trim() ||
    $('meta[property="og:title"]').attr("content") ||
    $("title").text().trim();
  const paragraphs = [];
  $("article p, main p, .post-content p, .entry-content p, p").each((_, el) => {
    const t = $(el).text().trim();
    if (t.length > 50) paragraphs.push(t);
  });
  const body = paragraphs.slice(0, 40).join("\n\n");
  if (!body) throw new Error("Could not extract article text from this URL.");
  return { title, body, source: new URL(url).hostname };
}

// ── Build analysis prompt ───────────────────────────────────────────
function buildPrompt(title, body, source) {
  return `You are TruthAI, an elite fact-checking and misinformation detection system.
Analyze the following news article with maximum precision.

TITLE: ${title || "Not provided"}
SOURCE DOMAIN: ${source || "Unknown"}
CONTENT:
"""
${body.slice(0, 5000)}
"""

Return ONLY a single valid JSON object. No markdown. No extra text. No code fences. Exactly this structure:

{
  "verdict": "REAL" | "FAKE" | "MISLEADING" | "SATIRE" | "UNVERIFIED",
  "credibility_score": <0-100 integer>,
  "confidence": <0-100 integer>,
  "summary": "<3 sentence plain-English analysis of the article>",
  "verdict_reasoning": "<Why you assigned this verdict>",
  "red_flags": ["<flag 1>", "<flag 2>", "<flag 3>"],
  "positive_signals": ["<signal 1>", "<signal 2>"],
  "writing_analysis": {
    "tone": "<neutral|sensational|emotional|balanced|manipulative>",
    "clickbait_score": <0-10>,
    "emotional_manipulation": <0-10>,
    "factual_precision": <0-10>,
    "grammar_quality": <0-10>
  },
  "source_analysis": {
    "domain_trust": "<high|medium|low|unknown>",
    "bias_detected": "<left|right|center|none|unknown>",
    "transparency_level": "<high|medium|low>"
  },
  "claims_to_verify": ["<key claim 1>", "<key claim 2>", "<key claim 3>"],
  "recommended_sources": ["<trusted source to cross check>", "<another source>"],
  "reader_tip": "<one actionable verification tip for this specific article>"
}`;
}

// ── POST /api/analyze ───────────────────────────────────────────────
app.post("/api/analyze", async (req, res) => {
  const { text, title, url } = req.body;

  if (!GROQ_API_KEY) {
    return res
      .status(400)
      .json({ error: "GROQ_API_KEY is not set. Please add it to your .env file." });
  }

  try {
    let articleTitle = title || "";
    let articleBody = text || "";
    let articleSource = "Pasted Text";

    if (url && url.startsWith("http")) {
      const fetched = await fetchArticle(url);
      articleTitle = fetched.title;
      articleBody = fetched.body;
      articleSource = fetched.source;
    }

    if (!articleBody || articleBody.trim().length < 40) {
      return res
        .status(400)
        .json({ error: "Please provide at least 40 characters of article text." });
    }

    const groqResponse = await axios.post(
      GROQ_URL,
      {
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "user", content: buildPrompt(articleTitle, articleBody, articleSource) },
        ],
        temperature: 0.3,
        max_tokens: 2048,
      },
      {
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    const rawText = groqResponse.data.choices?.[0]?.message?.content || "";

    const match = rawText.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("AI returned an unexpected response format.");

    const analysis = JSON.parse(match[0]);
    analysis.meta = {
      article_title: articleTitle,
      article_source: articleSource,
      analyzed_at: new Date().toISOString(),
    };

    res.json({ success: true, analysis });
  } catch (err) {
    console.error("[TruthAI Error]", err.response?.data || err.message);
    const msg = err.response?.data?.error?.message || err.message || "Analysis failed.";
    res.status(500).json({ error: msg });
  }
});

// ── GET /api/health ─────────────────────────────────────────────────
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    app: "TruthAI v1.0.0",
    api_key_configured: !!GROQ_API_KEY,
  });
});

// ── Start ───────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
  ████████╗██████╗ ██╗   ██╗████████╗██╗  ██╗ █████╗ ██╗
  ╚══██╔══╝██╔══██╗██║   ██║╚══██╔══╝██║  ██║██╔══██╗██║
     ██║   ██████╔╝██║   ██║   ██║   ███████║███████║██║
     ██║   ██╔══██╗██║   ██║   ██║   ██╔══██║██╔══██║██║
     ██║   ██║  ██║╚██████╔╝   ██║   ██║  ██║██║  ██║██║
     ╚═╝   ╚═╝  ╚═╝ ╚═════╝    ╚═╝   ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝

  TruthAI is running → http://localhost:${PORT}
  API Key: ${GROQ_API_KEY ? "Configured (Groq)" : "Missing — add GROQ_API_KEY to .env"}
  `);
});
