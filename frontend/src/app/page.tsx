'use client';

import Link from 'next/link';
import { ArrowRight, Globe, Brain, Search, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';

const features = [
  {
    icon: Globe,
    title: 'Real-Time Translation',
    description: 'Speak in your language and hear everyone in theirs. AI-powered translation for 19+ languages.',
  },
  {
    icon: Brain,
    title: 'AI Memory',
    description: 'Never miss a detail. AI generates summaries, action items, and key decisions automatically.',
  },
  {
    icon: Search,
    title: 'Smart Search',
    description: 'Search across all your meetings. Find any moment, decision, or topic instantly.',
  },
  {
    icon: FileText,
    title: 'Meeting Summaries',
    description: 'Get concise summaries with action items, decisions, and follow-ups after every meeting.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Create a Meeting',
    description: 'Start a new meeting room and invite your team members with a single link.',
  },
  {
    number: '02',
    title: 'Speak Naturally',
    description: 'Talk in your preferred language. AI translates everything in real time for everyone.',
  },
  {
    number: '03',
    title: 'Review & Act',
    description: 'Get AI-generated summaries, transcripts, and action items after every meeting.',
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg">
            <Globe className="h-5 w-5 text-primary" />
            <span>Polyglot Meet</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login">
              <Button variant="ghost">Sign in</Button>
            </Link>
            <Link href="/register">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="container py-24 md:py-32">
          <div className="mx-auto max-w-3xl text-center space-y-8">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
              Break Language Barriers in{' '}
              <span className="text-primary">Real-Time Meetings</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              AI-powered meeting platform that translates conversations in real time. 
              Speak your language, understand everyone.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link href="/register">
                <Button size="lg" className="gap-2">
                  Get Started Free <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Button variant="outline" size="lg" asChild>
                <a href="#how-it-works">Learn More</a>
              </Button>
            </div>
          </div>
        </section>

        <section className="container py-24 border-t">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-3xl font-bold text-center mb-12">
              Everything you need for global meetings
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="p-6 rounded-xl border bg-card hover:shadow-md transition-shadow"
                  >
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <h3 className="font-semibold mb-2">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="container py-24 border-t">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-3xl font-bold text-center mb-12">How it works</h2>
            <div className="grid md:grid-cols-3 gap-8">
              {steps.map((step) => (
                <div key={step.number} className="text-center">
                  <div className="text-4xl font-bold text-primary/30 mb-4">{step.number}</div>
                  <h3 className="text-lg font-semibold mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-8">
        <div className="container text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Polyglot Meet. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
