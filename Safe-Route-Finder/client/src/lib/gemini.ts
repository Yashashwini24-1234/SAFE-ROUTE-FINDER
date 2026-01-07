import { useState, useEffect } from "react";
import { RouteInfo } from "@/services/routingService";

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  type?: "text" | "alert" | "route-info";
};

const MOCK_RESPONSES = {
  default: "I'm monitoring your route. The current path is 95% safe based on lighting and crowd data.",
  panic: "I've alerted your emergency contacts with your current location (40.7128° N, 74.0060° W). Stay in the open area near the convenience store. Police station is 0.4 miles away.",
  route_update: "I've updated your route to avoid the unlit park entrance. This adds 2 minutes but maintains a safety score of 92/100.",
  voice_confirmation: "I heard you. Setting destination to 'Home'. Finding the safest well-lit route."
};

export const useGemini = (availableRoutes: RouteInfo[] = []) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content: "Hi, I'm your Safety Assistant. Where are we going today?",
      type: "text"
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);

  const sendMessage = async (text: string, type: "text" | "panic" | "recommend" = "text") => {
    // Add user message
    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: text,
      type: "text"
    };
    setMessages(prev => [...prev, userMsg]);
    
    setIsTyping(true);

    // Simulate AI delay
    setTimeout(() => {
      let responseText = MOCK_RESPONSES.default;
      let responseType: Message["type"] = "text";

      if (type === "panic") {
        responseText = MOCK_RESPONSES.panic;
        responseType = "alert";
      } else if (type === "recommend" && availableRoutes.length > 0) {
        const sortedSafest = [...availableRoutes].sort((a, b) => (b.safetyScore || 0) - (a.safetyScore || 0));
        const sortedFastest = [...availableRoutes].sort((a, b) => a.duration - b.duration);
        
        const safest = sortedSafest[0];
        const fastest = sortedFastest[0];

        responseText = `I've analyzed your options. The Safest Route is ${safest.type} with a score of ${safest.safetyScore}/100. The Fastest Route is ${fastest.type}, taking ${Math.round(fastest.duration / 60)} minutes. I recommend the ${safest.type} route for maximum security.`;
        responseType = "route-info";
      } else if (text.toLowerCase().includes("home")) {
        responseText = MOCK_RESPONSES.voice_confirmation;
        responseType = "route-info";
      }

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: responseText,
        type: responseType
      };
      
      setMessages(prev => [...prev, aiMsg]);
      setIsTyping(false);
      
      // Simple TTS simulation
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(responseText);
        window.speechSynthesis.speak(utterance);
      }
    }, 1500);
  };

  return { messages, sendMessage, isTyping };
};
