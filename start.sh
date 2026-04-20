#!/bin/bash

# ─── CourseForge startup script ───────────────────────────────────────────────
set -e

echo ""
echo "╔══════════════════════════════════════╗"
echo "║        CourseForge - Setup           ║"
echo "╚══════════════════════════════════════╝"
echo ""

# Check node is installed
if ! command -v node &> /dev/null; then
  echo "❌ Node.js not found. Install from https://nodejs.org (v18+ recommended)"
  exit 1
fi

echo "✅ Node $(node -v) found"
echo ""

# ─── Backend setup ────────────────────────────────────────────────────────────
echo "📦 Installing backend dependencies..."
cd backend
npm install --silent
echo "✅ Backend dependencies installed"

# Create .env if not present
if [ ! -f .env ]; then
  cp .env.example .env
  echo ""
  echo "⚠️  Created backend/.env from template."
  echo "   Please open backend/.env and fill in your API keys, then run this script again."
  echo ""
  echo "   GROQ_API_KEY    → https://console.groq.com/keys (free)"
  echo "   YOUTUBE_API_KEY → https://console.cloud.google.com (Enable YouTube Data API v3)"
  echo ""
  exit 0
fi

# Check .env has real keys
source .env
if [[ "$GROQ_API_KEY" == "your_groq_api_key_here" || -z "$GROQ_API_KEY" ]]; then
  echo "❌ GROQ_API_KEY not set in backend/.env"
  echo "   Get a free key at https://console.groq.com/keys"
  exit 1
fi
if [[ "$YOUTUBE_API_KEY" == "your_youtube_api_key_here" || -z "$YOUTUBE_API_KEY" ]]; then
  echo "❌ YOUTUBE_API_KEY not set in backend/.env"
  exit 1
fi

echo "✅ API keys loaded"
cd ..

# ─── Frontend setup ───────────────────────────────────────────────────────────
echo ""
echo "📦 Installing frontend dependencies..."
cd frontend
npm install --silent
echo "✅ Frontend dependencies installed"
cd ..

# ─── Launch both servers ──────────────────────────────────────────────────────
echo ""
echo "🚀 Starting servers..."
echo "   Backend  → http://localhost:3002"
echo "   Frontend → http://localhost:3000"
echo ""
echo "   Press Ctrl+C to stop both servers."
echo ""

# Run both concurrently in background
(cd backend && node server.js) &
BACKEND_PID=$!

(cd frontend && npm start) &
FRONTEND_PID=$!

# Trap Ctrl+C to kill both
trap "echo ''; echo 'Stopping servers...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT

wait
