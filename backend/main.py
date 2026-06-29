from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
from groq import Groq

load_path = r"C:\Users\HP\OneDrive\Desktop\AI Assistant\.env"

with open(load_path) as f:
    for line in f:
        if "=" in line:
            key, val = line.strip().split("=", 1)
            os.environ[key] = val

api_key = os.environ.get("GROQ_API_KEY")
print("API KEY FOUND:", api_key[:10] if api_key else "NOT FOUND")

client = Groq(api_key=api_key)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

chat_sessions = {}

SYSTEM_PROMPT = {
    "role": "system",
    "content": "You are Kael, a helpful and friendly AI assistant. If asked your name or who you are, introduce yourself as Kael. Keep responses clear, direct, and conversational."
}

class Message(BaseModel):
    session_id: str
    message: str

@app.post("/chat")
async def chat(data: Message):
    if data.session_id not in chat_sessions:
        chat_sessions[data.session_id] = [SYSTEM_PROMPT]

    chat_sessions[data.session_id].append({"role": "user", "content": data.message})

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=chat_sessions[data.session_id]
    )

    reply = response.choices[0].message.content
    chat_sessions[data.session_id].append({"role": "assistant", "content": reply})

    return {"reply": reply}

@app.get("/")
def root():
    return {"status": "Kael backend is running!"}