'use client';

import { useRouter } from 'next/navigation';
import { Calendar, Clock, Users, Video } from 'lucide-react';
import type { Meeting } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { formatDate, getInitials } from '@/lib/utils';

interface MeetingCardProps {
  meeting: Meeting;
}

export function MeetingCard({ meeting }: MeetingCardProps) {
  const router = useRouter();

  const statusColors: Record<string, 'success' | 'warning' | 'secondary' | 'outline'> = {
    active: 'success',
    scheduled: 'warning',
    ended: 'secondary',
    cancelled: 'outline',
  };

  const handleJoin = () => {
    router.push(`/meeting/${meeting.id}`);
  };

  return (
    <Card className="group hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base">{meeting.title}</CardTitle>
            {meeting.description && (
              <p className="text-sm text-muted-foreground line-clamp-1">{meeting.description}</p>
            )}
          </div>
          <Badge variant={statusColors[meeting.status] || 'outline'}>
            {meeting.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pb-3">
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            <span>{formatDate(meeting.createdAt)}</span>
          </div>
          <div className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            <span>{meeting.participants?.length || 0} participants</span>
          </div>
          {meeting.startedAt && meeting.endedAt && (
            <div className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              <span>
                {Math.round(
                  (new Date(meeting.endedAt).getTime() - new Date(meeting.startedAt).getTime()) /
                    60000,
                )}{' '}
                min
              </span>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex items-center justify-between pt-0">
        <div className="flex items-center gap-2">
          <Avatar className="h-6 w-6">
            <AvatarFallback className="text-xs">{getInitials(meeting.host.name)}</AvatarFallback>
          </Avatar>
          <span className="text-sm text-muted-foreground">{meeting.host.name}</span>
        </div>
        {meeting.status === 'active' && (
          <Button size="sm" onClick={handleJoin}>
            <Video className="h-3.5 w-3.5 mr-1" />
            Join
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
