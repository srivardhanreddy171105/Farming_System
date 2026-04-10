<<<<<<< HEAD
# Farming_System
=======
# 🌱 Uzhavar-Sethu – Smart Agriculture Platform

An AI-powered smart agriculture platform for Tamil Nadu farmers, built with React + Vite.

## Features
- 🔬 **AI Crop Disease Detection** — Upload leaf photo, Gemini Vision diagnoses the disease
- 🌤️ **Live Weather** — Real-time weather via Open-Meteo (free, no key needed), search any location
- 📈 **Market Price Intelligence** — Mandi prices with AI-powered sell recommendations
- 🤝 **Find Buyers** — Connect directly with traders, FPOs, exporters
- 💧 **Irrigation Advisory** — AI water recommendations based on crop/soil/weather
- 📦 **Shelf Life Predictor** — AI freshness analysis of harvested produce
- 🚜 **Equipment Rental** — Peer-to-peer equipment sharing
- 🤖 **AI Chatbot** — Full context-aware farming assistant (Tamil + English)
- 🌐 **Bilingual** — Full English + Tamil toggle

---

## Quick Start

### Step 1 — Install Node.js
Download and install Node.js (v18 or newer) from: https://nodejs.org

### Step 2 — Set up the project
```bash
# Open terminal in VS Code (Ctrl+` or Terminal → New Terminal)
cd uzhavar-sethu
npm install
```

### Step 3 — Add your Gemini API key (required for AI features)
1. Copy the example env file:
   ```bash
   cp .env.example .env
   ```
2. Open `.env` in VS Code
3. Replace `MY_GEMINI_API_KEY` with your actual key from Google AI Studio.
4. Save the file

Your `.env` file should look like:
```
GEMINI_API_KEY="AIzaSy..."
```

### Step 4 — Run the app
```bash
npm run dev
```

Open your browser and go to: **http://localhost:3000**

---

## What works WITHOUT an API key
- Live weather (Open-Meteo is free, no key needed)
- Market prices table and charts
- Irrigation calculator (sliders)
- Buyer marketplace
- Equipment rental
- Disease Detection **Demo** button (shows a pre-filled result)
- Chatbot with limited preset answers

## What needs the API key
- Disease Detection AI analysis (real diagnosis from leaf photos)
- Market Price AI recommendations (live AI advice per crop)
- Shelf Life Predictor AI analysis
- Chatbot full conversation (all topics, Tamil responses)

---

## Tech Stack
- **React 18** with React Router v6
- **Vite** build tool
- **Open-Meteo API** — free weather (no key needed)
- **Google Gemini API** — AI features (key required)
- Zero external UI libraries — all styles custom-built
>>>>>>> 7979972 (Initial commit)
