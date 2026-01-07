import { useState, useRef, useEffect } from "react";
import { Send, AlertTriangle, X, Zap, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useGemini, Message } from "@/lib/gemini";
import { cn } from "@/lib/utils";
import { RouteInfo } from "@/services/routingService";

interface GeminiDrawerProps {
  availableRoutes?: RouteInfo[];
}

export function GeminiDrawer({ availableRoutes = [] }: GeminiDrawerProps) {
  const { messages, sendMessage, isTyping } = useGemini(availableRoutes);
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const handleSend = () => {
    if (!inputValue.trim()) return;
    sendMessage(inputValue);
    setInputValue("");
  };

  const handlePanic = () => {
    sendMessage("I feel unsafe!", "panic");
  };

  const handleAnalyze = () => {
    sendMessage("Which route should I take?", "recommend");
  };

  return (
    <div className="absolute bottom-0 left-0 right-0 z-20 flex flex-col justify-end pointer-events-none">
      {/* Action Bar Floating */}
      <div className="w-full flex justify-between items-end px-4 mb-4 pointer-events-auto">
        <Button 
          variant="secondary"
          size="icon"
          onClick={() => setIsOpen(true)}
          className={cn(
            "rounded-full shadow-xl h-16 w-16 bg-white dark:bg-slate-900 text-primary border-slate-200 transition-all duration-300 hover:scale-105",
            isOpen && "opacity-0 scale-90 pointer-events-none"
          )}
        >
          <div className="relative">
            <Zap className="h-8 w-8 fill-primary" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
            </span>
          </div>
        </Button>

        <Button 
          variant="destructive" 
          size="lg"
          onClick={handlePanic}
          className="rounded-full shadow-xl shadow-red-500/20 h-16 px-8 text-lg font-bold animate-in slide-in-from-bottom-10"
        >
          <AlertTriangle className="mr-2 h-6 w-6" />
          I FEEL UNSAFE
        </Button>
      </div>

      {/* Drawer */}
      <div className={cn(
        "bg-white dark:bg-slate-900 rounded-t-3xl shadow-[0_-4px_20px_-5px_rgba(0,0,0,0.1)] transition-all duration-500 ease-in-out pointer-events-auto border-t border-slate-100 dark:border-slate-800",
        isOpen ? "h-[50vh] opacity-100 translate-y-0" : "h-0 opacity-0 translate-y-full overflow-hidden"
      )}>
        <div className="flex flex-col h-full px-4 pb-4">
          <div 
            className="w-full h-8 flex items-center justify-center cursor-pointer"
            onClick={() => setIsOpen(false)}
          >
            <div className="w-12 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700" />
          </div>

          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 text-lg">
              <Zap className="h-5 w-5 text-primary" />
              Safety Assistant
            </h3>
            <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="rounded-full">
              <X className="h-5 w-5" />
            </Button>
          </div>

          <ScrollArea className="flex-1 pr-4 mb-4 -mr-4">
            <div className="space-y-4 px-1 pb-4">
              {availableRoutes.length > 0 && messages.length === 1 && (
                <div className="flex justify-center mb-4">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={handleAnalyze}
                    className="rounded-full gap-2 border-primary/20 text-primary hover:bg-primary/5"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Analyze Best Route
                  </Button>
                </div>
              )}
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex w-full",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-4 py-3 text-sm",
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-br-none"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-none",
                      msg.type === "alert" && "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900"
                    )}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-slate-100 dark:bg-slate-800 rounded-2xl rounded-bl-none px-4 py-3 flex gap-1">
                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
                  </div>
                </div>
              )}
              <div ref={scrollRef} />
            </div>
          </ScrollArea>

          <div className="flex gap-2 mt-auto">
            <Input
              placeholder="Type or use voice..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              className="rounded-full bg-slate-50 dark:bg-slate-800 border-0 ring-offset-0 focus-visible:ring-1"
            />
            <Button size="icon" className="rounded-full shrink-0" onClick={handleSend}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
