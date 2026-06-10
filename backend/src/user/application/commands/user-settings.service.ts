import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { UpdateLanguageInput } from '../../domain/user.types';

@Injectable()
export class UserSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async updateLanguagePreferences(
    userId: string,
    input: UpdateLanguageInput,
  ): Promise<{ speakLanguage: string; hearLanguage: string }> {
    const prefs = await this.prisma.languagePreference.upsert({
      where: { userId },
      update: {
        ...(input.speakLanguage ? { speakLanguage: input.speakLanguage } : {}),
        ...(input.hearLanguage ? { hearLanguage: input.hearLanguage } : {}),
      },
      create: {
        userId,
        speakLanguage: input.speakLanguage || 'en',
        hearLanguage: input.hearLanguage || 'en',
      },
    });

    return {
      speakLanguage: prefs.speakLanguage,
      hearLanguage: prefs.hearLanguage,
    };
  }
}
