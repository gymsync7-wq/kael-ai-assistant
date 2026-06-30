# Kael — AI Assistant

A full-stack AI chat application built from scratch, inspired by ChatGPT and Claude. Kael features a real-time conversational AI powered by Llama 3, wrapped in a custom React frontend with an animated 3D particle interface.

## Demo

Kael runs as a web app with a fully animated, reactive UI — built to feel like a futuristic AI assistant rather than a plain chatbot.

## Features

- **Real-time AI chat** powered by Llama 3.3 70B via the Groq API
- **Multi-turn conversation memory** within a session
- **Animated 3D particle background** built with Three.js — reacts visually when the AI is processing a response
- **Custom-built REST API** backend for handling chat sessions
- **Progressive Web App (PWA)-ready** — installable on mobile without an app store
- **Clean, glassmorphic UI** with no third-party UI libraries — fully custom styled

## Tech Stack

**Frontend**
- React (Vite)
- Three.js — for the real-time 3D particle scene
- Vanilla CSS-in-JS (no UI framework)

**Backend**
- FastAPI (Python)
- Groq API — running Llama 3.3 70B
- python-dotenv for environment variable management

## Project Structure

```
kael-ai-assistant/
├── backend/
│   └── main.py          # FastAPI server, Groq API integration
├── frontend/
│   ├── src/
│   │   ├── App.jsx       # Main chat UI + Three.js particle scene
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+
- A free Groq API key from [console.groq.com](https://console.groq.com)

### Backend Setup

```bash
cd backend
pip install fastapi uvicorn groq python-dotenv
```

Create a `.env` file in the project root with:
```
GROQ_API_KEY=your_groq_api_key_here
```

Run the backend:
```bash
python -m uvicorn main:app --reload
```

The backend will run on `http://localhost:8000`

### Frontend Setup

```bash
cd frontend
npm install
npm install three
npm run dev
```

The frontend will run on `http://localhost:5173`

## How It Works

1. The user sends a message through the React chat interface
2. The frontend makes a POST request to the FastAPI backend at `/chat`
3. The backend forwards the conversation history to Groq's API, which runs Llama 3.3 70B
4. The AI's response is sent back and displayed in the chat
5. The Three.js particle scene reacts visually while the AI is "thinking"

## Roadmap

- [ ] Persistent memory across sessions (database integration)
- [ ] Web search tool integration
- [ ] File and image upload support
- [ ] Full PWA manifest for mobile installation
- [ ] Voice input/output

## Author

Built by Mohammed Shamil KK as a portfolio project exploring full-stack development, LLM integration, and real-time 3D web graphics.

## License

This project is open source and available for learning purposes.
