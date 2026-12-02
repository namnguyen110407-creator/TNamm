# VietTutor AI — Vietnamese AI Tutor for Foreigners

An interactive Windows web application where an AI tutor (**Cô Linh** or **Thầy Minh**) chats with learners in Vietnamese, detects mistakes in real time, and explains how to fix them in English.

## How to Run on Windows

1. **Recommended (enables microphone voice input + local web server):**
   Double-click **`Launch-VietTutor.bat`**.
   It starts a zero-dependency local server (`server.ps1`) and opens `http://localhost:8765/` in your default browser.
2. **Quick open (no terminal window):**
   Double-click **`index.html`** directly to open in Microsoft Edge or Google Chrome.

## Features

- **Real-Time Mistake Detection & Coaching:**
  - **Tones & Diacritics:** Catches missing/wrong tones (`toi` → `tôi`, `cam on` → `cảm ơn`, `pho` → `phở`).
  - **Grammar:** Detects English `"is + adjective"` transfer errors (`Tôi là khỏe` → `Tôi khỏe`).
  - **Word Order:** Fixes English adjective-before-noun order (`ngon phở` → `phở ngon`) and front-loaded question words (`Bao nhiêu cái áo này?` → `Cái áo này bao nhiêu tiền?`).
  - **Classifiers:** Catches missing Vietnamese classifiers (`một cà phê` → `một ly cà phê`, `hai phở` → `hai tô phở`).
  - **Politeness & Vocabulary:** Coaches polite particles (`ạ`) and translates accidentally mixed English words.
- **Two AI Modes:**
  - **Smart Offline Tutor (Default):** Works immediately with zero setup or API keys.
  - **Live AI Tutor (Optional):** Connect a Google Gemini API key or OpenAI-compatible API key in **AI & Voice Settings** for open-ended LLM conversation + structured error analysis.
- **Roleplay Scenarios:** Daily Small Talk, Pho & Coffee Stall, Market & Shopping, Grab & Directions, Hobbies & Work.
- **Mistake Notebook & Practice Drill:** Automatically saves every mistake for later review and interactive correction drills.
- **6 Tones & Alphabet Lab:** Interactive pitch contour visuals + Vietnamese audio pronunciation.
- **Built-in Telex Helper & Vietnamese Keys:** Helps foreigners type Vietnamese diacritics on an English Windows keyboard.
