'use client';

import { useState, useEffect, useRef } from 'react';
import { Send, X } from 'lucide-react';
import { meetingService } from '@/services/meeting.service';
import { createSocket, getSocket } from '@/lib/socket';
import { useAuthStore } from '@/stores/authStore';
import type { ChatMessage } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChatMessage as ChatMessageBubble } from './chat-message';

interface ChatPanelProps {
  meetingId: string;
  onClose: () => void;
}

export function ChatPanel({ meetingId, onClose }: ChatPanelProps) {
  const { user, accessToken } = useAuthStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const socket = getSocket() || createSocket(accessToken || undefined);

    socket.on('chat:message', (message: ChatMessage) => {
      setMessages((prev) => [...prev, message]);
    });

    loadHistory();

    return () => {
      socket.off('chat:message');
    };
  }, [meetingId, accessToken]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const loadHistory = async () => {
    try {
      const history = await meetingService.getChatHistory(meetingId);
      setMessages(history);
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim()) return;
    const content = input.trim();
    setInput('');

    const socket = getSocket();
    if (socket) {
      socket.emit('chat:send', { meetingId, content });
    } else {
      try {
        await meetingService.sendChatMessage(meetingId, content);
      } catch {
        // will retry
      }
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `temp-${Date.now()}`,
        meetingId,
        userId: user?.id || '',
        content,
        createdAt: new Date().toISOString(),
        user: user!,
      },
    ]);
  };

  return (
    <div className="flex flex-col h-full border-l bg-background w-80">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <h3 className="font-semibold text-sm">Chat</h3>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        {isLoading ? (
          <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
            Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
            No messages yet. Start the conversation!
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => (
              <ChatMessageBubble key={msg.id} message={msg} />
            ))}
          </div>
        )}
      </ScrollArea>

      <div className="p-3 border-t">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={!input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
