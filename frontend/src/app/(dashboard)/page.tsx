'use client';

import { useState, useEffect } from 'react';
import { Search, Plus } from 'lucide-react';
import { meetingService } from '@/services/meeting.service';
import type { Meeting } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { MeetingCard } from '@/components/meeting/meeting-card';
import { CreateMeetingDialog } from '@/components/meeting/create-meeting-dialog';
import { JoinMeetingDialog } from '@/components/meeting/join-meeting-dialog';

export default function DashboardPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadMeetings();
  }, []);

  const loadMeetings = async () => {
    try {
      const data = await meetingService.list();
      setMeetings(data);
    } catch {
      // handle error
    } finally {
      setIsLoading(false);
    }
  };

  const activeMeetings = meetings.filter((m) => m.status === 'active');
  const upcomingMeetings = meetings.filter((m) => m.status === 'scheduled');
  const pastMeetings = meetings.filter(
    (m) => m.status === 'ended' || m.status === 'cancelled',
  );

  const filteredMeetings = (list: Meeting[]) =>
    list.filter(
      (m) =>
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.host.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );

  const renderMeetingList = (list: Meeting[]) => {
    if (list.length === 0) {
      return (
        <div className="text-center py-12 text-muted-foreground">
          <p>No meetings found</p>
          <CreateMeetingDialog />
        </div>
      );
    }
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.map((meeting) => (
          <MeetingCard key={meeting.id} meeting={meeting} />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Your Meetings</h1>
        <div className="flex items-center gap-2">
          <JoinMeetingDialog />
          <CreateMeetingDialog />
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search meetings..."
          className="pl-9 max-w-sm"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-3 p-6 border rounded-xl">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ))}
        </div>
      ) : (
        <Tabs defaultValue="active" className="space-y-4">
          <TabsList>
            <TabsTrigger value="active">
              Active{activeMeetings.length > 0 && ` (${activeMeetings.length})`}
            </TabsTrigger>
            <TabsTrigger value="upcoming">
              Upcoming{upcomingMeetings.length > 0 && ` (${upcomingMeetings.length})`}
            </TabsTrigger>
            <TabsTrigger value="past">
              Past{pastMeetings.length > 0 && ` (${pastMeetings.length})`}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="active" className="space-y-4">
            {renderMeetingList(filteredMeetings(activeMeetings))}
          </TabsContent>
          <TabsContent value="upcoming" className="space-y-4">
            {renderMeetingList(filteredMeetings(upcomingMeetings))}
          </TabsContent>
          <TabsContent value="past" className="space-y-4">
            {renderMeetingList(filteredMeetings(pastMeetings))}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
