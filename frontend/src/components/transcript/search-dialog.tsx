'use client';

import { useState } from 'react';
import { Search, FileText } from 'lucide-react';
import { meetingService } from '@/services/meeting.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDate } from '@/lib/utils';

interface SearchDialogProps {
  meetingId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SearchDialog({ meetingId, open, onOpenChange }: SearchDialogProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [scope, setScope] = useState<'meeting' | 'global'>('meeting');
  const [searched, setSearched] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setIsSearching(true);
    setSearched(true);
    try {
      if (scope === 'meeting') {
        const data = await meetingService.searchTranscripts(meetingId, query);
        setResults(data);
      } else {
        const data = await meetingService.globalSearch(query);
        setResults(data);
      }
    } catch {
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Search Transcripts</DialogTitle>
          <DialogDescription>
            Search within this meeting or across all your meetings.
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          <Button
            variant={scope === 'meeting' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setScope('meeting')}
          >
            This Meeting
          </Button>
          <Button
            variant={scope === 'global' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setScope('global')}
          >
            All Meetings
          </Button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch();
          }}
          className="flex gap-2"
        >
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search transcripts..."
            className="flex-1"
          />
          <Button type="submit" disabled={isSearching || !query.trim()}>
            <Search className="h-4 w-4 mr-2" />
            Search
          </Button>
        </form>

        <ScrollArea className="h-[300px]">
          {isSearching ? (
            <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
              Searching...
            </div>
          ) : searched && results.length === 0 ? (
            <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
              No results found for &ldquo;{query}&rdquo;
            </div>
          ) : (
            <div className="space-y-2">
              {results.map((result: any, i: number) => (
                <div
                  key={result.id || i}
                  className="p-3 rounded-lg border hover:bg-accent cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-xs font-medium">{result.user?.name || 'Unknown'}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {result.createdAt ? formatDate(result.createdAt) : ''}
                    </span>
                  </div>
                  <p className="text-sm">{result.originalText || result.content}</p>
                  {result.translations && result.translations.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-1 italic">
                      {result.translations[0]?.translatedText}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
