import { useEffect, useState } from "react";

const messages = [
  {
    text: "Customer Care / WhatsApp: +91 7349558926",
    href: "https://wa.me/917349558926",
  },
  {
    text: "Follow Us @yumi_dxb on Instagram",
    href: "https://www.instagram.com/yumi_dxb",
  },
];

export default function AnnouncementBar() {
  const [currentMessage, setCurrentMessage] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentMessage((prev) => (prev + 1) % messages.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  if (!visible) return null;

  const active = messages[currentMessage];

  return (
    <div className="bg-[#2E2A27] text-white text-xs sm:text-sm">
      <div className="max-w-7xl mx-auto min-h-[40px] py-1.5 flex items-center justify-center relative px-10">
        <a
          key={currentMessage}
          href={active.href}
          target="_blank"
          rel="noopener noreferrer"
          className="animate-fade tracking-wide text-center hover:text-[#C3A274] transition"
        >
          {active.text}
        </a>

        <button
          onClick={() => setVisible(false)}
          aria-label="Dismiss announcement"
          className="absolute right-2 w-9 h-9 flex items-center justify-center text-base hover:text-[#C3A274] transition duration-300"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
