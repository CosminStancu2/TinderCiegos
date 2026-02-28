export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly accessibilityMessage: string;
  public readonly errors?: any[];

  constructor(
    statusCode: number,
    message: string,
    accessibilityMessage: string,
    errors?: any[],
    isOperational: boolean = true
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.accessibilityMessage = accessibilityMessage;
    this.errors = errors;

    Object.setPrototypeOf(this, ApiError.prototype);
    Error.captureStackTrace(this);
  }

  // Static factory methods for common error types
  static badRequest(message: string, accessibilityMessage: string, errors?: any[]): ApiError {
    return new ApiError(400, message, accessibilityMessage, errors);
  }

  static unauthorized(message: string = 'Unauthorized', accessibilityMessage: string = 'No autorizado'): ApiError {
    return new ApiError(401, message, accessibilityMessage);
  }

  static forbidden(message: string = 'Forbidden', accessibilityMessage: string = 'Prohibido'): ApiError {
    return new ApiError(403, message, accessibilityMessage);
  }

  static notFound(message: string = 'Not Found', accessibilityMessage: string = 'No encontrado'): ApiError {
    return new ApiError(404, message, accessibilityMessage);
  }

  static conflict(message: string, accessibilityMessage: string): ApiError {
    return new ApiError(409, message, accessibilityMessage);
  }

  static unprocessableEntity(message: string, accessibilityMessage: string, errors?: any[]): ApiError {
    return new ApiError(422, message, accessibilityMessage, errors);
  }

  static tooManyRequests(message: string = 'Too Many Requests', accessibilityMessage: string = 'Demasiadas solicitudes'): ApiError {
    return new ApiError(429, message, accessibilityMessage);
  }

  static internal(message: string = 'Internal Server Error', accessibilityMessage: string = 'Error interno del servidor'): ApiError {
    return new ApiError(500, message, accessibilityMessage, undefined, false);
  }

  static serviceUnavailable(message: string = 'Service Unavailable', accessibilityMessage: string = 'Servicio no disponible'): ApiError {
    return new ApiError(503, message, accessibilityMessage);
  }
}

export class ValidationError extends ApiError {
  constructor(message: string, accessibilityMessage: string, errors: any[]) {
    super(400, message, accessibilityMessage, errors);
  }
}

export class AuthenticationError extends ApiError {
  constructor(message: string = 'Authentication failed', accessibilityMessage: string = 'Autenticación fallida') {
    super(401, message, accessibilityMessage);
  }
}

export class AuthorizationError extends ApiError {
  constructor(message: string = 'Access denied', accessibilityMessage: string = 'Acceso denegado') {
    super(403, message, accessibilityMessage);
  }
}

export class NotFoundError extends ApiError {
  constructor(resource: string = 'Resource') {
    super(404, `${resource} not found`, `${resource} no encontrado`);
  }
}

export class ConflictError extends ApiError {
  constructor(message: string, accessibilityMessage: string) {
    super(409, message, accessibilityMessage);
  }
}

export class RateLimitError extends ApiError {
  constructor(message: string = 'Rate limit exceeded', accessibilityMessage: string = 'Límite de solicitudes excedido') {
    super(429, message, accessibilityMessage);
  }
}

export class DatabaseError extends ApiError {
  constructor(message: string = 'Database operation failed', accessibilityMessage: string = 'Error en operación de base de datos') {
    super(500, message, accessibilityMessage, undefined, false);
  }
}

export class ExternalServiceError extends ApiError {
  constructor(service: string, accessibilityMessage?: string) {
    super(
      503,
      `${service} service unavailable`,
      accessibilityMessage || `Servicio ${service} no disponible`
    );
  }
}