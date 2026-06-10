import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Meeting - Polyglot Meet',
};

export default function MeetingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-screen bg-black">{children}</div>;
}
