import { Module } from '@nestjs/common';
import { WebRtcGateway } from './infrastructure/gateways/webrtc.gateway';
import { WebRtcService } from './application/webrtc.service';

@Module({
  providers: [WebRtcGateway, WebRtcService],
  exports: [WebRtcService],
})
export class WebRtcModule {}
