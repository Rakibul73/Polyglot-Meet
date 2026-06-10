import { Module } from '@nestjs/common';
import { ChatController } from './infrastructure/controllers/chat.controller';
import { ChatService } from './application/chat.service';

@Module({
  controllers: [ChatController],
  providers: [ChatService],
  exports: [ChatService],
})
export class ChatModule {}
