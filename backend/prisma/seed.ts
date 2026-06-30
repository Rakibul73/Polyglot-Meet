import { PrismaClient, UserRole, MeetingStatus, ParticipantStatus, TranscriptType } from '@prisma/client';
import * as bcryptjs from 'bcryptjs';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('Seeding database...');

  const passwordHash = await bcryptjs.hash('Password123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@polyglotmeet.com' },
    update: {},
    create: {
      email: 'admin@polyglotmeet.com',
      passwordHash,
      name: 'Admin User',
      role: UserRole.admin,
      isActive: true,
      languagePreferences: {
        create: { speakLanguage: 'en', hearLanguage: 'en' },
      },
    },
  });
  console.log(`Admin user created: ${admin.email}`);

  const user1 = await prisma.user.upsert({
    where: { email: 'alice@example.com' },
    update: {},
    create: {
      email: 'alice@example.com',
      passwordHash,
      name: 'Alice Johnson',
      role: UserRole.host,
      isActive: true,
      languagePreferences: {
        create: { speakLanguage: 'en', hearLanguage: 'es' },
      },
    },
  });
  console.log(`User 1 created: ${user1.email}`);

  const user2 = await prisma.user.upsert({
    where: { email: 'bob@example.com' },
    update: {},
    create: {
      email: 'bob@example.com',
      passwordHash,
      name: 'Bob Martinez',
      role: UserRole.participant,
      isActive: true,
      languagePreferences: {
        create: { speakLanguage: 'es', hearLanguage: 'en' },
      },
    },
  });
  console.log(`User 2 created: ${user2.email}`);

  // Clean up existing seed data for this specific meeting to make seed idempotent
  const seedMeetingId = '00000000-0000-0000-0000-000000000001';
  await prisma.translation.deleteMany({ where: { meetingId: seedMeetingId } });
  await prisma.embedding.deleteMany({ where: { meetingId: seedMeetingId } });
  await prisma.transcript.deleteMany({ where: { meetingId: seedMeetingId } });
  await prisma.summary.deleteMany({ where: { meetingId: seedMeetingId } });
  await prisma.actionItem.deleteMany({ where: { meetingId: seedMeetingId } });
  await prisma.chatMessage.deleteMany({ where: { meetingId: seedMeetingId } });
  await prisma.participant.deleteMany({ where: { meetingId: seedMeetingId } });
  await prisma.meeting.deleteMany({ where: { id: seedMeetingId } });

  const meeting = await prisma.meeting.upsert({
    where: { id: seedMeetingId },
    update: {},
    create: {
      id: seedMeetingId,
      title: 'Welcome Meeting - Polyglot Meet Demo',
      description: 'An introductory meeting to demonstrate Polyglot Meet capabilities',
      status: MeetingStatus.ended,
      hostId: user1.id,
      startedAt: new Date(Date.now() - 3600000),
      endedAt: new Date(Date.now() - 1800000),
      participants: {
        create: [
          {
            userId: user1.id,
            status: ParticipantStatus.joined,
            joinedAt: new Date(Date.now() - 3600000),
            leftAt: new Date(Date.now() - 1800000),
            isAudioOn: true,
            isVideoOn: true,
          },
          {
            userId: user2.id,
            status: ParticipantStatus.joined,
            joinedAt: new Date(Date.now() - 3550000),
            leftAt: new Date(Date.now() - 1800000),
            isAudioOn: true,
            isVideoOn: true,
          },
        ],
      },
    },
  });
  console.log(`Sample meeting created: ${meeting.title}`);

  const transcript1 = await prisma.transcript.create({
    data: {
      meetingId: meeting.id,
      userId: user1.id,
      originalText: 'Welcome everyone to this Polyglot Meet demo. Today we will explore real-time multilingual meeting capabilities.',
      detectedLang: 'en',
      type: TranscriptType.original,
      translations: {
        create: {
          meetingId: meeting.id,
          userId: user1.id,
          targetLang: 'es',
          translatedText: 'Bienvenidos a todos a esta demostración de Polyglot Meet. Hoy exploraremos las capacidades de reuniones multilingües en tiempo real.',
        },
      },
    },
  });
  console.log(`Transcript 1 created: ${transcript1.id}`);

  const transcript2 = await prisma.transcript.create({
    data: {
      meetingId: meeting.id,
      userId: user2.id,
      originalText: '¡Gracias! Estoy emocionado de probar la traducción en tiempo real.',
      detectedLang: 'es',
      type: TranscriptType.original,
      translations: {
        create: {
          meetingId: meeting.id,
          userId: user2.id,
          targetLang: 'en',
          translatedText: 'Thank you! I am excited to try real-time translation.',
        },
      },
    },
  });
  console.log(`Transcript 2 created: ${transcript2.id}`);

  await prisma.chatMessage.createMany({
    data: [
      {
        meetingId: meeting.id,
        userId: user1.id,
        content: 'Hello everyone! Welcome to the meeting.',
      },
      {
        meetingId: meeting.id,
        userId: user2.id,
        content: 'Hi Alice! Great to be here.',
      },
      {
        meetingId: meeting.id,
        userId: user1.id,
        content: 'Let me share my screen to show the translation feature.',
      },
    ],
  });
  console.log('Chat messages created');

  await prisma.summary.create({
    data: {
      meetingId: meeting.id,
      summary: 'The team discussed the features of Polyglot Meet, including real-time translation, screen sharing, and meeting recording. Both participants agreed on the next steps for testing.',
      keyDecisions: [
        { decision: 'Proceed with beta testing', owner: 'Alice', dueDate: '2026-07-01' },
        { decision: 'Add support for 5 more languages', owner: 'Bob', dueDate: '2026-08-01' },
      ],
      risks: [
        { risk: 'Translation latency may impact user experience', severity: 'medium' },
      ],
      followUps: [
        { action: 'Schedule next demo with larger group', assignee: 'Alice' },
        { action: 'Prepare feedback survey', assignee: 'Bob' },
      ],
    },
  });
  console.log('Meeting summary created');

  await prisma.actionItem.createMany({
    data: [
      {
        meetingId: meeting.id,
        description: 'Set up CI/CD pipeline for backend deployment',
        assigneeId: user1.id,
        isCompleted: false,
      },
      {
        meetingId: meeting.id,
        description: 'Create test plan for multilingual support',
        assigneeId: user2.id,
        dueDate: new Date(Date.now() + 7 * 24 * 3600000),
        isCompleted: false,
      },
    ],
  });
  console.log('Action items created');

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
