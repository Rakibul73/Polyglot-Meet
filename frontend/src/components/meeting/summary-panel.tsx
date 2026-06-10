'use client';

import { useState, useEffect } from 'react';
import { FileDown, AlertTriangle, ArrowRight, CheckCircle2, ListChecks } from 'lucide-react';
import { meetingService } from '@/services/meeting.service';
import type { Summary } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';

interface SummaryPanelProps {
  meetingId: string;
}

export function SummaryPanel({ meetingId }: SummaryPanelProps) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSummary();
  }, [meetingId]);

  const loadSummary = async () => {
    try {
      const data = await meetingService.getSummary(meetingId);
      setSummary(data);
    } catch {
      // summary might not be ready yet
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = () => {
    if (!summary) return;
    const content = `Meeting Summary
==============

${summary.summary}

Key Decisions:
${summary.keyDecisions.map((d) => `  • ${d}`).join('\n')}

Action Items:
${summary.actionItems.map((a) => `  • ${a.description}${a.assigneeId ? ` (assigned to: ${a.assigneeId})` : ''}`).join('\n')}

Risks:
${summary.risks.map((r) => `  • ${r}`).join('\n')}

Follow-ups:
${summary.followUps.map((f) => `  • ${f}`).join('\n')}
`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meeting-summary-${meetingId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Summary exported!');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
        Loading summary...
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
        Summary not available yet. The meeting may still be in progress.
      </div>
    );
  }

  return (
    <ScrollArea className="h-full p-6">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Meeting Summary</h2>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <FileDown className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground leading-relaxed">{summary.summary}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Key Decisions
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summary.keyDecisions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No key decisions recorded.</p>
            ) : (
              <ul className="space-y-2">
                {summary.keyDecisions.map((d, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <ArrowRight className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-blue-500" />
              Action Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summary.actionItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">No action items recorded.</p>
            ) : (
              <ul className="space-y-2">
                {summary.actionItems.map((a, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <span>{a.description}</span>
                      {a.assigneeId && (
                        <span className="text-muted-foreground ml-1">— {a.assigneeId}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Risks
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summary.risks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No risks identified.</p>
            ) : (
              <ul className="space-y-2">
                {summary.risks.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Follow-ups</CardTitle>
          </CardHeader>
          <CardContent>
            {summary.followUps.length === 0 ? (
              <p className="text-sm text-muted-foreground">No follow-ups recorded.</p>
            ) : (
              <ul className="space-y-2">
                {summary.followUps.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <ArrowRight className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </ScrollArea>
  );
}
