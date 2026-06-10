'use client';

import { Languages } from 'lucide-react';
import type { ChatMessage } from '@/types';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getInitials } from '@/lib/utils';
import { format } from 'date-fns';

interface ChatMessageProps {
  message: ChatMessage;
  showTranslated?: boolean;
}

export function ChatMessage({ message, showTranslated }: ChatMessageProps) {
  return (
    <div className="flex gap-2 group">
      <Avatar className="h-7 w-7 mt-0.5 flex-shrink-0">
        <AvatarFallback className="text-[10px]">
          {getInitials(message.user.name)}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium">{message.user.name}</span>
          <span className="text-[10px] text-muted-foreground">
            {format(new Date(message.createdAt), 'HH:mm')}
          </span>
        </div>
        <p className="text-sm mt-0.5 break-words">{message.content}</p>
        {showTranslated && (
          <div className="flex items-center gap-1 mt-1">
            <Languages className="h-3 w-3 text-primary" />
            <span className="text-[10px] text-primary">Translated</span>
          </div>
        )}
      </div>
    </div>
  );
}
