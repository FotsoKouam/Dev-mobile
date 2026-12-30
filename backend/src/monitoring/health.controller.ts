import { Controller, Get, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { Public } from '../auth/decorators/public.decorator.js';

export interface ReadinessResponse {
  status: 'ok';
  database: 'up';
  uptimeSeconds: number;
  databaseLatencyMs: number;
}

/**
 * Supervision : `/api/health/ready` dit si le serveur peut vraiment répondre (base de données jointe).
 * À brancher sur la sonde de l'hébergeur (Render : « Health Check Path ») ou sur un outil externe.
 * `/health` (AppController) reste la sonde simple « le processus tourne ».
 */
@ApiTags('health')
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly dataSource: DataSource) {}

  @Public()
  @Get('ready')
  @ApiOperation({ summary: 'Vérifier que le serveur et la base de données répondent' })
  @ApiOkResponse({ description: 'Serveur et base de données disponibles' })
  @ApiServiceUnavailableResponse({ description: 'Base de données injoignable' })
  async ready(): Promise<ReadinessResponse> {
    const start = Date.now();
    try {
      await this.dataSource.query('SELECT 1');
    } catch (error) {
      this.logger.error(`Base de données injoignable : ${(error as Error).message}`);
      throw new ServiceUnavailableException('Base de données injoignable');
    }
    return {
      status: 'ok',
      database: 'up',
      uptimeSeconds: Math.round(process.uptime()),
      databaseLatencyMs: Date.now() - start,
    };
  }
}
