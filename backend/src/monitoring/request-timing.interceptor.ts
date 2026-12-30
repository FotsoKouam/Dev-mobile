import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

/** Durée au-delà de laquelle une requête est signalée dans les journaux. */
export const SLOW_REQUEST_MS = 1000;

/**
 * Mesure de performance : journalise (niveau warn) toute requête plus lente que SLOW_REQUEST_MS,
 * avec méthode, route et durée. Ne journalise ni le corps, ni les en-têtes, ni les paramètres
 * de requête (ils peuvent contenir des données personnelles ou des jetons).
 */
@Injectable()
export class RequestTimingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Performance');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const request = context.switchToHttp().getRequest<{ method: string; route?: { path?: string }; url: string }>();
    const start = Date.now();
    const log = () => {
      const duration = Date.now() - start;
      if (duration >= SLOW_REQUEST_MS) {
        const route = request.route?.path ?? request.url.split('?')[0];
        this.logger.warn(`${request.method} ${route} : ${duration} ms`);
      }
    };
    return next.handle().pipe(tap({ next: log, error: log }));
  }
}
