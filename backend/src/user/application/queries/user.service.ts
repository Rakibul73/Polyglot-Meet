import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { NotFoundError } from '../../../common/domain/errors';
import { UserProfile } from '../../domain/user.types';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string): Promise<UserProfile> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        languagePreferences: {
          select: { speakLanguage: true, hearLanguage: true },
        },
      },
    });

    if (!user) {
      throw new NotFoundError('User', userId);
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      languagePreferences: user.languagePreferences.map((lp) => ({
        speakLanguage: lp.speakLanguage,
        hearLanguage: lp.hearLanguage,
      })),
    };
  }

  async getLanguagePreferences(userId: string): Promise<{ speakLanguage: string; hearLanguage: string }> {
    const prefs = await this.prisma.languagePreference.findUnique({
      where: { userId },
    });

    if (!prefs) {
      return { speakLanguage: 'en', hearLanguage: 'en' };
    }

    return {
      speakLanguage: prefs.speakLanguage,
      hearLanguage: prefs.hearLanguage,
    };
  }
}
