
'use client';

import * as React from 'react';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { Loader2, Send, User, Sparkles, Trash2 } from 'lucide-react'; // Added Trash2
import { useMutation } from '@tanstack/react-query';
import { processUserChatMessage, type ChatInput, type ChatOutput } from '@/ai/flows/ai-chat-flow';
import { cn } from '@/lib/utils';
import { format } from 'date-fns'; // For current date

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

export default function AiChatPage() {
  const { user, loading: authLoading, currency } = useAuth();
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [inputValue, setInputValue] = React.useState('');
  const scrollAreaRef = React.useRef<HTMLDivElement>(null);

  const chatMutation = useMutation<ChatOutput, Error, ChatInput>({
    mutationFn: async (input) => {
      return processUserChatMessage(input);
    },
    onSuccess: (data) => {
      setMessages((prevMessages) => [
        ...prevMessages,
        { id: crypto.randomUUID(), text: data.aiResponse, sender: 'ai', timestamp: new Date() },
      ]);
    },
    onError: (error) => {
      setMessages((prevMessages) => [
        ...prevMessages,
        { id: crypto.randomUUID(), text: `Error: ${error.message}`, sender: 'ai', timestamp: new Date() },
      ]);
    },
  });

  React.useEffect(() => {
    // Scroll to bottom when messages change
    if (scrollAreaRef.current) {
      const viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (viewport) {
        viewport.scrollTop = viewport.scrollHeight;
      }
    }
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!inputValue.trim() || chatMutation.isPending || !user) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      text: inputValue,
      sender: 'user',
      timestamp: new Date(),
    };
    setMessages((prevMessages) => [...prevMessages, userMessage]);
    
    chatMutation.mutate({ 
      userInput: inputValue,
      userId: user.uid,
      currency: currency, 
      currentDate: format(new Date(), 'yyyy-MM-dd'),
    });
    setInputValue('');
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  if (authLoading) {
    return (
      <div className="container mx-auto flex h-full items-center justify-center py-10">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto py-10 text-center">
        <PageHeader title="AI Chat Assistant" description="Interact with BudgetFlow using natural language." />
        <p className="text-muted-foreground">Please log in to use the AI Chat Assistant.</p>
        <Button asChild className="mt-4">
          <Link href="/login">Go to Login</Link>
        </Button>
      </div>
    );
  }
  
  const getUserFallback = () => {
    if (user?.displayName) return user.displayName.charAt(0).toUpperCase();
    if (user?.email) return user.email.charAt(0).toUpperCase();
    return "U";
  }


  return (
    <div className="container mx-auto flex h-[calc(100vh-8rem)] flex-col py-6 sm:h-[calc(100vh-10rem)]">
      <PageHeader title="AI Chat Assistant" description="Ask questions or tell BudgetFlow what to do. Try 'give me a financial summary'." />
      <Card className="flex flex-1 flex-col shadow-lg">
        <CardHeader className="border-b flex flex-row justify-between items-center">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Chat with BudgetFlow AI
          </CardTitle>
          {messages.length > 0 && (
            <Button variant="ghost" size="icon" onClick={handleClearChat} title="Clear Chat">
              <Trash2 className="h-5 w-5 text-muted-foreground hover:text-destructive" />
              <span className="sr-only">Clear Chat</span>
            </Button>
          )}
        </CardHeader>
        <CardContent className="flex-1 p-0">
          <ScrollArea className="h-full p-4 sm:p-6" ref={scrollAreaRef}>
            <div className="space-y-6">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    'flex items-start gap-3',
                    msg.sender === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  {msg.sender === 'ai' && (
                    <Avatar className="h-8 w-8 border">
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        <Sparkles className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={cn(
                      'max-w-[80%] rounded-lg px-3 py-2 text-sm shadow whitespace-pre-wrap',
                      msg.sender === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    )}
                  >
                    <p>{msg.text}</p>
                    <p className={cn("mt-1 text-xs", msg.sender === 'user' ? 'text-primary-foreground/70' : 'text-muted-foreground/70' )}>
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  {msg.sender === 'user' && (
                    <Avatar className="h-8 w-8 border">
                      <AvatarImage src={user?.photoURL || undefined} alt={user?.displayName || 'User'} />
                      <AvatarFallback>{getUserFallback()}</AvatarFallback>
                    </Avatar>
                  )}
                </div>
              ))}
               {messages.length === 0 && (
                <div className="text-center text-muted-foreground py-10">
                  <p>No messages yet. Start a conversation!</p>
                  <p className="text-xs mt-1">Try asking: "Can you give me a summary of my finances?"</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
        <CardFooter className="border-t pt-4">
          <form onSubmit={handleSendMessage} className="flex w-full items-center gap-2">
            <Input
              type="text"
              placeholder="Type your message..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={chatMutation.isPending}
              className="flex-1"
            />
            <Button type="submit" disabled={chatMutation.isPending || !inputValue.trim()}>
              {chatMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span className="sr-only">Send</span>
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}
