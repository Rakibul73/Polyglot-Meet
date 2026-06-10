import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { MeetingService } from '../../application/commands/meeting.service';
import { CurrentUser, JwtPayload } from '../../../common/infrastructure/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../../common/infrastructure/pipes/zod-validation.pipe';
import { createMeetingSchema, joinMeetingSchema, CreateMeetingInput, JoinMeetingInput } from '../dto/meeting.dto';
import { MeetingResponse, ParticipantResponse } from '../../domain/meeting.types';

@Controller('meetings')
export class MeetingController {
  constructor(private readonly meetingService: MeetingService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser() user: JwtPayload,
    @Body(new ZodValidationPipe(createMeetingSchema)) body: CreateMeetingInput,
  ): Promise<MeetingResponse> {
    return this.meetingService.create(user.sub, body);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async list(@CurrentUser() user: JwtPayload): Promise<MeetingResponse[]> {
    return this.meetingService.listForUser(user.sub);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async getById(@Param('id') id: string): Promise<MeetingResponse & { participants: ParticipantResponse[] }> {
    return this.meetingService.getById(id);
  }

  @Post(':id/join')
  @HttpCode(HttpStatus.OK)
  async join(
    @CurrentUser() user: JwtPayload,
    @Param('id') meetingId: string,
    @Body(new ZodValidationPipe(joinMeetingSchema)) body: JoinMeetingInput,
  ): Promise<ParticipantResponse> {
    return this.meetingService.join(user.sub, meetingId, body);
  }

  @Post(':id/leave')
  @HttpCode(HttpStatus.NO_CONTENT)
  async leave(
    @CurrentUser() user: JwtPayload,
    @Param('id') meetingId: string,
  ): Promise<void> {
    return this.meetingService.leave(user.sub, meetingId);
  }

  @Post(':id/remove/:participantId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeParticipant(
    @CurrentUser() user: JwtPayload,
    @Param('id') meetingId: string,
    @Param('participantId') participantId: string,
  ): Promise<void> {
    return this.meetingService.removeParticipant(user.sub, meetingId, participantId);
  }

  @Patch(':id/end')
  @HttpCode(HttpStatus.OK)
  async endMeeting(
    @CurrentUser() user: JwtPayload,
    @Param('id') meetingId: string,
  ): Promise<MeetingResponse> {
    return this.meetingService.endMeeting(user.sub, meetingId);
  }

  @Patch(':id/audio')
  @HttpCode(HttpStatus.NO_CONTENT)
  async toggleAudio(
    @CurrentUser() user: JwtPayload,
    @Param('id') meetingId: string,
    @Body() body: { isAudioOn: boolean },
  ): Promise<void> {
    return this.meetingService.updateParticipantAudio(user.sub, meetingId, body.isAudioOn);
  }

  @Get(':id/participants')
  @HttpCode(HttpStatus.OK)
  async getParticipants(@Param('id') meetingId: string): Promise<ParticipantResponse[]> {
    return this.meetingService.getParticipants(meetingId);
  }
}
