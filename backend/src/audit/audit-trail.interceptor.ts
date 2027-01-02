import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { concatMap, Observable } from 'rxjs';
import { Repository } from 'typeorm';
import { AuditLog } from '../auth/audit-log.entity.js';
import { PERMISSIONS_KEY } from '../auth/decorators/require-permissions.decorator.js';

const VERBS: Record<string, string> = { POST: 'create', PATCH: 'update', PUT: 'update', DELETE: 'delete' };
const ALREADY_LOGGED = new Set(['documents_delete']);

interface AuditedRequest {
  method: string;
  route?: { path?: string };
  params?: Record<string, string>;
  body?: Record<string, unknown>;
  user?: { id: string };
  ip?: string;
  headers: Record<string, string | undefined>;
}

@Injectable()
export class AuditTrailInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditTrailInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    @InjectRepository(AuditLog)
    private readonly auditLogsRepository: Repository<AuditLog>,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const request = context.switchToHttp().getRequest<AuditedRequest>();
    const permissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const action = actionOf(request);
    if (!permissions?.length || !request.user || !action || ALREADY_LOGGED.has(action)) return next.handle();
    return next.handle().pipe(
      concatMap(async (result) => {
        await this.save(request, action, result);
        return result;
      }),
    );
  }

  private async save(request: AuditedRequest, action: string, result: unknown): Promise<void> {
    try {
      await this.auditLogsRepository.save(
        this.auditLogsRepository.create({
          actorUserId: request.user!.id,
          action,
          target: targetOf(request, result),
          ipAddress: request.ip ?? null,
          userAgent: request.headers['user-agent'] ?? null,
        }),
      );
    } catch (error) {
      this.logger.error(`Action ${action} non inscrite au journal : ${(error as Error).message}`);
    }
  }
}

export function actionOf(request: Pick<AuditedRequest, 'method' | 'route'>): string | null {
  const verb = VERBS[request.method];
  const segments = (request.route?.path ?? '').split('/').filter((part) => part && part !== 'api' && !part.startsWith(':'));
  const resource = segments.at(-1);
  return verb && resource ? `${resource}_${verb}` : null;
}

export function targetOf(request: Pick<AuditedRequest, 'params' | 'body'>, result: unknown): string {
  const { id, userId } = request.params ?? {};
  const identifier = userId ?? id ?? (result as { id?: string } | undefined)?.id ?? Object.values(request.params ?? {})[0];
  const fields = Object.keys(request.body ?? {}).join(', ');
  return [identifier, fields].filter(Boolean).join(' · ');
}
