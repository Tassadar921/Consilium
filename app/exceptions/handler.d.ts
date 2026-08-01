import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http';
import type { StatusPageRange, StatusPageRenderer } from '@adonisjs/core/types/http';
export default class HttpExceptionHandler extends ExceptionHandler {
    protected debug: boolean;
    protected renderStatusPages: boolean;
    protected statusPages: Record<StatusPageRange, StatusPageRenderer>;
    handle(error: unknown, ctx: HttpContext): Promise<any>;
    report(error: unknown, ctx: HttpContext): Promise<void>;
}
