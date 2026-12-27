import { useEffect, useRef, useState } from "react";
import {
  FiSend,
  FiX,
  FiMic,
  FiMicOff,
  FiVolume2,
  FiMessageCircle,
} from "react-icons/fi";
import { getAllProducts } from "../../firebase/productService";
import logo from "../../assets/images/logo/logo.png";
import "./ChatWidget.css";
import ReactMarkdown from "react-markdown";

const STORAGE_KEY = "yumi-chat-messages";
const STARTER_MESSAGE = {
  role: "assistant",
  content: "Hi! I’m the Yumi Assistant. I can help you find an outfit or answer questions about shipping, returns, and payments.",
};

const SUGGESTIONS = [
  "Help me find a kaftan",
  "What is your return policy?",
  "How long does shipping take?",
];

function readStoredMessages() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) && saved.length ? saved : [STARTER_MESSAGE];
  } catch {
    return [STARTER_MESSAGE];
  }
}

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState(readStoredMessages);
  const [isSending, setIsSending] = useState(false);
  const [catalogue, setCatalogue] = useState([]);
  const inputRef = useRef(null);
  const messagesRef = useRef(null);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);
  const [lastReply, setLastReply] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    getAllProducts()
      .then((products) => setCatalogue(products.map(({ id, name, price, category, description, image, images }) => ({
        id,
        name,
        price,
        category,
        description,
        image: image || images?.[0] || "",
      }))))
      .catch(() => setCatalogue([]));
  }, []);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);
  useEffect(() => {
  return () => {
    speechSynthesis.cancel();
  };
}, []);

  useEffect(() => {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;


  if (!SpeechRecognition) return;

  const recognition = new SpeechRecognition();

  recognition.lang = "en-US";
  recognition.continuous = false;
recognition.interimResults = false;
recognition.maxAlternatives = 1;

  recognition.onstart = () => {
  console.log("Listening...");
  setListening(true);
};

recognition.onresult = (event) => {
  // Ignore partial results
  if (!event.results[event.results.length - 1].isFinal) return;

  const text = event.results[event.results.length - 1][0].transcript;

  console.log("Heard:", text);

  recognition.stop(); // Stop listening immediately
  setListening(false);

  setMessage(text);
  sendMessage(text);
};

recognition.onend = () => {
  console.log("Recognition ended");
  setListening(false);
};

recognition.onerror = (event) => {
  console.log("Recognition error:", event.error);
  setListening(false);
};

  recognitionRef.current = recognition;

  speechSynthesis.onvoiceschanged = () => {
    speechSynthesis.getVoices();
  };
}, []);

  async function sendMessage(rawMessage) {
  const text = rawMessage.trim();
  if (!text || isSending) return;

  const nextMessages = [...messages, { role: "user", content: text }];
  setMessages(nextMessages);
  setMessage("");
  setIsSending(true);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: text,
        history: nextMessages.slice(-8),
        catalogue,
        page: window.location.pathname,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to get a response.");
    }

    setMessages((current) => [
  ...current,
  {
    role: "assistant",
    content: data.reply,
  },
]);

setLastReply(data.reply);

if (!recognitionRef.current || !listening) {
  startSpeaking(data.reply);
}

  } catch (error) {
    console.error(error);

    setMessages((current) => [
      ...current,
      {
        role: "assistant",
        content:
          "I'm sorry, I can't connect right now. Please try again shortly.",
      },
    ]);
  } finally {
    setIsSending(false);
  }
}
function startSpeaking(text) {
  speechSynthesis.cancel();
  setIsSpeaking(false);

  const utterance = new SpeechSynthesisUtterance(text);

  const voices = speechSynthesis.getVoices();

  const femaleVoice =
    voices.find(v => v.name.includes("Google UK English Female")) ||
    voices.find(v => v.name.includes("Microsoft Sonia")) ||
    voices.find(v => v.name.includes("Microsoft Natasha")) ||
    voices.find(v => v.name.includes("Samantha")) ||
    voices.find(v => v.name.includes("Zira")) ||
    voices.find(v => v.name.toLowerCase().includes("female")) ||
    voices.find(v => v.lang === "en-US") ||
    voices[0];

  utterance.voice = femaleVoice;
  utterance.rate = 0.95;
  utterance.pitch = 1.2;
  utterance.volume = 1;

  utterance.onstart = () => setIsSpeaking(true);
  utterance.onend = () => setIsSpeaking(false);
  utterance.onerror = () => setIsSpeaking(false);

  speechSynthesis.speak(utterance);
}
function toggleSpeech() {
  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
    setIsSpeaking(false);
  } else if (lastReply) {
    startSpeaking(lastReply);
  }
}
function startListening() {
  if (!recognitionRef.current) return;

  // Stop AI speech
  speechSynthesis.cancel();
  setIsSpeaking(false);

  // If already listening, stop it
  try {
    recognitionRef.current.abort();
  } catch (e) {}

  setListening(true);

  recognitionRef.current.start();

  // Safety timeout: stop listening after 8 seconds
  setTimeout(() => {
    if (recognitionRef.current && listening) {
      recognitionRef.current.stop();
    }
  }, 8000);
}
  return (
    <div className="yumi-chat" aria-live="polite">
      {isOpen && (
        <section className="yumi-chat__panel" aria-label="Yumi customer support chat">
          <header className="yumi-chat__header">
            <img src={logo} alt="Yumi" className="yumi-chat__logo" />
            <div>
              <h2>Yumi Assistant</h2>
              <p><span /> Customer support</p>
            </div>
            <button type="button" className="yumi-chat__close" onClick={() => {
  speechSynthesis.cancel();
  setIsSpeaking(false);
  setIsOpen(false);
}} aria-label="Close chat">
              <FiX />
            </button>
          </header>

          <div className="yumi-chat__messages" ref={messagesRef}>
            {messages.map((item, index) => (
  <div
    key={`${item.role}-${index}`}
    className={`yumi-chat__message yumi-chat__message--${item.role}`}
  >
    <ReactMarkdown
      components={{
        a: ({ href, children }) => (
          <a
            href={href}
            style={{
              color: "#465348",
              fontWeight: 600,
              textDecoration: "underline",
            }}
          >
            {children}
          </a>
        ),
      }}
    >
      {item.content}
    </ReactMarkdown>
  </div>
))}
            {isSending && <p className="yumi-chat__typing">Yumi Assistant is typing…</p>}
          </div>

          <div className="yumi-chat__suggestions">
            {SUGGESTIONS.map((suggestion) => (
              <button key={suggestion} type="button" onClick={() => sendMessage(suggestion)} disabled={isSending}>
                {suggestion}
              </button>
            ))}
          </div>
          {listening && (
  <div className="yumi-chat__listening">
    🎤 Listening...
  </div>
)}

          <form className="yumi-chat__form" onSubmit={(event) => { event.preventDefault(); sendMessage(message); }}>
            <label className="sr-only" htmlFor="yumi-chat-input">Your message</label>
           

<input
  id="yumi-chat-input"
  ref={inputRef}
  value={message}
  onChange={(event) => setMessage(event.target.value)}
  maxLength="1000"
  placeholder="Type your message…"
  disabled={isSending}
/>

{/* Speaker Button */}
<button
  type="button"
  className="yumi-chat__voice"
  onClick={toggleSpeech}
  disabled={!lastReply}
  aria-label={isSpeaking ? "Stop speaking" : "Speak last reply"}
>
  {isSpeaking ? "⏹️" : "🔊"}
</button>

{/* Mic Button */}
<button
  type="button"
  className="yumi-chat__voice"
  onClick={startListening}
  disabled={listening}
  aria-label="Voice input"
>
  {listening ? <FiMicOff /> : <FiMic />}
</button>

{/* Send Button */}
<button
  type="submit"
  className="yumi-chat__send"
  aria-label="Send message"
  disabled={isSending || !message.trim()}
>
  <FiSend />
</button>



          </form>
          <p className="yumi-chat__notice">Messages are processed to provide support.</p>
        </section>
      )}

      <button type="button" className="yumi-chat__launcher" onClick={() => {
  if (isOpen) {
    speechSynthesis.cancel();
    setIsSpeaking(false);
  }
  setIsOpen((open) => !open);
}} aria-expanded={isOpen} aria-label={isOpen ? "Close Yumi Assistant" : "Open Yumi Assistant"}>
        {isOpen ? <FiX /> : <FiMessageCircle size={22} strokeWidth={1.75} />}
        {!isOpen && <span className="yumi-chat__tooltip">Style Assistant</span>}
      </button>
    </div>
  );
}
