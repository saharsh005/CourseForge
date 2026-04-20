# 🎓 CourseForge

**AI-curated YouTube course playlists** — powered by Groq + YouTube Data API v3.

Enter any topic and CourseForge will:
1. Use **Groq** to break your topic into 6 ordered learning concepts
2. Search **YouTube** for the best tutorial video per concept
3. **Rank** candidates by a weighted views × likes score
4. **Deduplicate channels** so every video comes from a different creator
5. Display a beautiful playlist with direct watch links

---

## 📁 Project Structure

```
courseforge/
├── backend/
│   ├── server.js          ← Express API server (Node.js)
│   ├── package.json
│   ├── .env               ← Your API keys (you create this)
│   └── .env.example       ← Template
├── frontend/
│   ├── src/
│   │   ├── App.js         ← Main React component
│   │   ├── index.js
│   │   └── index.css      ← All styles
│   ├── public/
│   │   └── index.html
│   └── package.json
├── start.sh               ← One-command startup (Mac/Linux)
└── README.md
```

---

## 🔑 Getting API Keys

### Groq API Key (Free)
1. Go to [https://console.groq.com/keys](https://console.groq.com/keys)
2. Sign in or create an account
3. Click **"Create API Key"**
4. Copy the key

> **Groq is free** with generous rate limits.

### YouTube Data API Key (Free)
1. Go to [https://console.cloud.google.com](https://console.cloud.google.com)
2. Create a project (or use an existing one)
3. Go to **APIs & Services → Library**
4. Search for **"YouTube Data API v3"** → Enable it
5. Go to **APIs & Services → Credentials**
6. Click **"+ Create Credentials" → API Key**
7. Copy the key

> The free tier gives you **10,000 quota units/day**. One course generation uses ~70–100 units (well within the limit).

---

## 🚀 Quick Start

### Option A — One command (Mac / Linux)

```bash
cd courseforge
chmod +x start.sh
./start.sh
```

The script will:
- Install all dependencies automatically
- Create `backend/.env` if it doesn't exist (then ask you to fill in keys)
- Launch both servers

### Option B — Manual (Windows / any OS)

**Step 1 — Set up backend:**
```bash
cd courseforge/backend
npm install
cp .env.example .env
# Open .env in any text editor and fill in your keys
```

**Step 2 — Start backend:**
```bash
# In terminal 1 (inside /backend)
node server.js
# → Running on http://localhost:3002
```

**Step 3 — Start frontend:**
```bash
# In terminal 2 (inside /frontend)
cd ../frontend
npm install
npm start
# → Opens http://localhost:3000
```

---

## ⚙️ Configuration (`backend/.env`)

```env
GEMINI_API_KEY=AIza...          # From Google AI Studio
YOUTUBE_API_KEY=AIza...         # From Google Cloud Console
PORT=3002                       # Backend port (optional, default 3002)
```

The frontend proxies `/api/*` requests to `localhost:3002` automatically (configured in `frontend/package.json`).

---

## 🎯 How the Ranking Works

Each video candidate gets a **score**:

```
score = log(1 + views) × 0.65  +  log(1 + likes) × 0.35
```

- **Log scale** prevents mega-viral videos from completely dominating
- **Views weighted higher** (0.65) because they reflect broader reach
- **Likes weighted lower** (0.35) as a quality signal

For each concept, CourseForge picks the **highest-scored video from a channel not yet used** in the playlist, ensuring diversity.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| AI | Google Gemini 2.5 Flash |
| Video | YouTube Data API v3 |
| Backend | Node.js + Express |
| Frontend | React 18 |
| Styling | Pure CSS (no UI library) |
| HTTP | Axios |

---

## ❓ Troubleshooting

**"GEMINI_API_KEY not set"** → Open `backend/.env` and paste your key (no quotes needed)

**"YouTube API error 403"** → Make sure YouTube Data API v3 is enabled in your Google Cloud project

**"YouTube API error 429"** → Daily quota exceeded (10,000 units/day). Wait until midnight Pacific time.

**Frontend shows blank page** → Make sure backend is running on port 3002 first

**CORS errors in browser** → You must run the React dev server (`npm start`), not open index.html directly

---

## 📝 Example Topics to Try

- `Machine Learning`
- `React Hooks`
- `Personal Finance`
- `Docker and Kubernetes`
- `Guitar for Beginners`
- `Stoic Philosophy`
- `Photography basics`
- `Python data science`
