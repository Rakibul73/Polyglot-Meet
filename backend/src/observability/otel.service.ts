import { Injectable, OnModuleInit } from '@nestjs/common';
import { LoggerService } from './logger.service';

@Injectable()
export class OtelService implements OnModuleInit {
  constructor(private readonly logger: LoggerService) {}

  async onModuleInit(): Promise<void> {
    try {
      const { NodeSDK } = await import('@opentelemetry/sdk-node');
      const { getNodeAutoInstrumentations } = await import('@opentelemetry/auto-instrumentations-node');
      const { PrometheusExporter } = await import('@opentelemetry/exporter-prometheus');

      const prometheusExporter = new PrometheusExporter({
        port: 9464,
        startServer: true,
      });

      const sdk = new NodeSDK({
        metricReader: prometheusExporter,
        instrumentations: [getNodeAutoInstrumentations()],
      });

      await sdk.start();
      this.logger.log('OpenTelemetry SDK started with Prometheus exporter on port 9464');
    } catch (error) {
      this.logger.warn(`OpenTelemetry initialization skipped: ${(error as Error).message}`);
    }
  }
}
