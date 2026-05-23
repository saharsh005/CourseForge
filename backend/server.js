require("dotenv").config();
const express = require("express");
const cors    = require("cors");
const axios   = require("axios");

const app = express();
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

const PORT            = process.env.PORT || 3002;
const GROQ_API_KEY    = process.env.GROQ_API_KEY;
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;

console.log("GROQ_API_KEY:   ", GROQ_API_KEY    ? "✅ present" : "❌ MISSING");
console.log("YOUTUBE_API_KEY:", YOUTUBE_API_KEY  ? "✅ present" : "❌ MISSING");

// ─── Groq models (fallback chain) ─────────────────────────────────────────────
const GROQ_MODELS = [
  "llama-3.3-70b-versatile",
  "llama3-70b-8192",
  "llama3-8b-8192",
  "mixtral-8x7b-32768",
];

// ─── Health check ─────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({ ok: true, groq: !!GROQ_API_KEY, youtube: !!YOUTUBE_API_KEY });
});

// ─── Groq helper ──────────────────────────────────────────────────────────────
async function callGroq(systemPrompt, userPrompt) {
  let lastErr = null;
  for (const model of GROQ_MODELS) {
    try {
      console.log(`  [Groq] trying ${model}…`);
      const res = await axios.post(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user",   content: userPrompt },
          ],
          temperature: 0.4,
          max_tokens:  2048,
        },
        {
          headers: {
            Authorization: `Bearer ${GROQ_API_KEY}`,
            "Content-Type": "application/json",
          },
        }
      );
      const text = res.data.choices?.[0]?.message?.content?.trim() || "";
      console.log(`  [Groq] ${model} responded (${text.length} chars)`);
      return { text, model };
    } catch (err) {
      const status = err?.response?.status;
      const msg    = err?.response?.data?.error?.message || err.message;
      console.error(`  [Groq] ${model} failed (${status}): ${msg}`);
      lastErr = err;
      if (status === 401) break;   // Auth error — stop immediately
      // 429 rate-limit → try next model
    }
  }
  throw lastErr || new Error("All Groq models failed");
}

// ─── Robust JSON array extractor ──────────────────────────────────────────────
function extractJsonArray(raw) {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const match = cleaned.match(/\[[\s\S]*\]/);
  if (!match) throw new Error("No JSON array found in response");
  return JSON.parse(match[0]);
}

// ─── Truncate description to first ~400 chars, ending at sentence boundary ────
function cleanDescription(raw = "") {
  if (!raw) return "";
  // Remove URLs and excessive whitespace
  const cleaned = raw
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (cleaned.length <= 400) return cleaned;
  // Cut at last sentence boundary before 400 chars
  const cut = cleaned.slice(0, 400);
  const lastPeriod = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(".\n"), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  if (lastPeriod > 200) return cut.slice(0, lastPeriod + 1) + "…";
  return cut + "…";
}

// ─── POST /api/concepts ───────────────────────────────────────────────────────
app.post("/api/concepts", async (req, res) => {
  const { topic, depth = "auto" } = req.body;
  if (!topic)        return res.status(400).json({ error: "topic is required" });
  if (!GROQ_API_KEY) return res.status(500).json({ error: "GROQ_API_KEY not set in .env" });

  const depthGuide = {
    concise:       "Generate 6–8 concepts. Essentials only.",
    standard:      "Generate 8–11 concepts. Cover all major areas.",
    comprehensive: "Generate 11–14 concepts. Be thorough, include subtopics.",
    auto: `Decide the count yourself based on breadth:
- Narrow / single-skill topics  → 6–8  (e.g. "CSS Flexbox", "Git basics")
- Mid-range topics              → 8–11 (e.g. "React", "Personal Finance")
- Broad / multi-domain topics   → 11–14 (e.g. "Machine Learning", "Full Stack Web Dev")
Do NOT pad with filler. Do NOT skip genuinely important subtopics.`,
  };

  const system = `You are an expert curriculum designer. You output ONLY raw JSON arrays — no markdown fences, no explanation, no extra text whatsoever.`;

  const user = `Design a structured YouTube self-study course on: "${topic}"

Depth instruction: ${depthGuide[depth] || depthGuide.auto}

Requirements:
1. Order concepts beginner → advanced, each building on the last.
2. Each entry must be a SHORT, SPECIFIC, YouTube-searchable phrase (4–8 words).
3. Phrase like a search query a learner would type: e.g. "React useState hook explained" not "Introduction to hooks".
4. No duplicate concepts, no filler, no overlap.
5. Hard cap: max 14 items.

Return ONLY a JSON array of strings. Example:
["python variables and data types", "python functions and scope", "python list comprehensions"]`;

  try {
    const { text, model } = await callGroq(system, user);
    const arr = extractJsonArray(text);
    const concepts = arr
      .filter(c => typeof c === "string" && c.trim())
      .map(c => c.trim())
      .slice(0, 14);
    if (concepts.length < 3) throw new Error(`Only ${concepts.length} concepts extracted — response was: ${text.slice(0, 200)}`);
    console.log(`✅ ${model}: ${concepts.length} concepts for "${topic}"`);
    res.json({ concepts, model, depth });
  } catch (err) {
    const detail = err?.response?.data?.error?.message || err.message;
    console.error("concepts error:", detail);
    res.status(500).json({ error: `Groq error: ${detail}` });
  }
});

// ─── GET /api/search ──────────────────────────────────────────────────────────
// Now also fetches video description from snippet
app.get("/api/search", async (req, res) => {
  const { query } = req.query;
  if (!query)           return res.status(400).json({ error: "query is required" });
  if (!YOUTUBE_API_KEY) return res.status(500).json({ error: "YOUTUBE_API_KEY not set in .env" });

  try {
    // 1. Search for videos
    const sRes = await axios.get("https://www.googleapis.com/youtube/v3/search", {
      params: {
        part:              "snippet",
        q:                 query + " tutorial",
        type:              "video",
        maxResults:        12,
        videoDuration:     "medium",
        relevanceLanguage: "en",
        key:               YOUTUBE_API_KEY,
      },
    });

    const ids = (sRes.data.items || [])
      .map(it => it.id?.videoId)
      .filter(Boolean)
      .join(",");

    if (!ids) return res.json({ videos: [] });

    // 2. Fetch stats + contentDetails + full snippet (includes description)
    //    Part "snippet" on /videos gives the full description field
    const stRes = await axios.get("https://www.googleapis.com/youtube/v3/videos", {
      params: {
        part: "statistics,snippet,contentDetails",
        id:   ids,
        key:  YOUTUBE_API_KEY,
      },
    });

    const videos = (stRes.data.items || []).map(v => ({
      id:          v.id,
      title:       v.snippet.title,
      channel:     v.snippet.channelTitle,
      channelId:   v.snippet.channelId,
      publishedAt: v.snippet.publishedAt,
      thumbnail:   v.snippet.thumbnails?.medium?.url || v.snippet.thumbnails?.default?.url || "",
      // ── NEW: cleaned description ──
      description: cleanDescription(v.snippet.description),
      views:       parseInt(v.statistics?.viewCount  || "0"),
      likes:       parseInt(v.statistics?.likeCount  || "0"),
      duration:    v.contentDetails?.duration || "",
    }));

    res.json({ videos });
  } catch (err) {
    const detail = err?.response?.data?.error?.message || err.message;
    console.error("search error:", detail);
    res.status(500).json({ error: `YouTube API error: ${detail}` });
  }
});

// ─── POST /api/playlist ───────────────────────────────────────────────────────
app.post("/api/playlist", async (req, res) => {
  const { conceptResults } = req.body;
  if (!Array.isArray(conceptResults))
    return res.status(400).json({ error: "conceptResults array required" });

  const usedChannels = new Set();
  const playlist     = [];

  for (const { concept, conceptIdx, videos } of conceptResults) {
    if (!videos?.length) continue;

    const scored = videos
      .map(v => ({
        ...v,
        concept,
        conceptIdx,
        // Weighted log score
        score: Math.log1p(v.views) * 0.65 + Math.log1p(v.likes) * 0.35,
      }))
      .sort((a, b) => b.score - a.score);

    // Prefer a channel not yet in the playlist
    const picked =
      scored.find(v => !usedChannels.has(v.channelId)) || scored[0];

    if (picked) {
      usedChannels.add(picked.channelId);
      playlist.push(picked);
    }
  }

  res.json({ playlist });
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🎓 CourseForge  →  http://localhost:${PORT}`);
  console.log(`   Groq key:    ${GROQ_API_KEY    ? "✅" : "❌ MISSING"}`);
  console.log(`   YouTube key: ${YOUTUBE_API_KEY ? "✅" : "❌ MISSING"}\n`);
});