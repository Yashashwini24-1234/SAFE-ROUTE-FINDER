import { Mic, MicOff } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface VoiceInputProps {
  onTranscript: (text: string) => void;
}

export function VoiceInput({ onTranscript }: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);

  const toggleListening = () => {
    if (isListening) {
      setIsListening(false);
      // Stop recognition logic would go here
      return;
    }

    setIsListening(true);
    
    // Simulate recognition
    // In a real app, use window.SpeechRecognition
    setTimeout(() => {
      onTranscript("Navigate home avoiding unlit streets");
      setIsListening(false);
    }, 2000);
  };

  return (
    <button
      onClick={toggleListening}
      className={cn(
        "h-14 w-14 rounded-full flex items-center justify-center shadow-lg transition-all duration-300",
        isListening 
          ? "bg-red-500 animate-pulse text-white" 
          : "bg-white text-primary hover:scale-105"
      )}
      aria-label={isListening ? "Stop listening" : "Start voice command"}
    >
      {isListening ? <MicOff size={24} /> : <Mic size={24} />}
    </button>
  );
}
