import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ChatService } from '../../application/chat.service';
import { CurrentUser, JwtPayload } from '../../../common/infrastructure/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../../common/infrastructure/pipes/zod-validation.pipe';
import { sendMessageSchema } from '../dto/chat.dto';
import { ChatMessageResponse } from '../../domain/chat.types';

@Controller('meetings/:id/messages')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async sendMessage(
    @CurrentUser() user: JwtPayload,
    @Param('id') meetingId: string,
    @Body(new ZodValidationPipe(sendMessageSchema)) body: { content: string },
  ): Promise<ChatMessageResponse> {
    return this.chatService.sendMessage(meetingId, user.sub, body.content);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async getMessages(
    @Param('id') meetingId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{
    messages: ChatMessageResponse[];
    total: number;
    page: number;
    limit: number;
  }> {
    return this.chatService.getMessages(
      meetingId,
      page ? parseInt(page, 10) : 1,
      limit ? Math.min(parseInt(limit, 10), 100) : 50,
    );
  }
}
