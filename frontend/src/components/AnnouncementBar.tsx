import { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const DEFAULT_MESSAGES = [
  "FREE SHIPPING ABOVE Rs.2000",
  "100% PREMIUM COTTON",
  "MADE WITH LOVE",
  "Express 3 Days Delivery",
];

const WEBSITE_BAR_GRADIENT = "from-purple-600 via-purple-500 to-blue-500";

const AnnouncementBar = () => {
  const [messages, setMessages] = useState<string[]>(DEFAULT_MESSAGES);
  const barGradient = WEBSITE_BAR_GRADIENT;

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_URL}/festival`);
        const data = await res.json();
        if (data.success && data.offer) {
          if (data.offer.isActive && data.offer.announcementText) {
            setMessages([
              data.offer.announcementText,
              "FREE SHIPPING ABOVE Rs.2000",
              "100% PREMIUM COTTON",
            ]);
          } else {
            setMessages(DEFAULT_MESSAGES);
          }
        }
      } catch {
        // Keep initial messages on network error
      }
    };
    load();
  }, []);

  return (
    <div className={`bg-gradient-to-r ${barGradient} text-white text-center py-2.5 overflow-hidden`}>
      <div className="flex items-center justify-center gap-2 flex-wrap px-4 animate-slideIn">
        {messages.map((msg, i) => (
          <span
            key={i}
            className="text-[0.68rem] font-semibold tracking-[0.18em] uppercase flex items-center gap-2 text-white"
          >
            {i > 0 && (
              <span className="opacity-70 text-[8px] animate-pulse text-white">✦</span>
            )}
            <span className="relative">
              {msg}
              <span className="absolute -bottom-0.5 left-0 w-0 h-px bg-white/50 transition-all duration-300 group-hover:w-full"></span>
            </span>
          </span>
        ))}
      </div>
    </div>
  );
};

export default AnnouncementBar;
