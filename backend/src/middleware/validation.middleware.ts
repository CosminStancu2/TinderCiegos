import Joi from 'joi';
import { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../errors/api.errors';

// Common validation schemas
export const commonSchemas = {
  id: Joi.string().uuid().required().messages({
    'string.uuid': 'ID must be a valid UUID',
    'any.required': 'ID is required'
  }),

  email: Joi.string().email().required().messages({
    'string.email': 'Must be a valid email address',
    'any.required': 'Email is required'
  }),

  password: Joi.string()
    .min(8)
    .max(50)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .required()
    .messages({
      'string.min': 'Password must be at least 8 characters long',
      'string.max': 'Password must not exceed 50 characters',
      'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      'any.required': 'Password is required'
    }),

  name: Joi.string().min(2).max(50).trim().required().messages({
    'string.min': 'Name must be at least 2 characters long',
    'string.max': 'Name must not exceed 50 characters',
    'any.required': 'Name is required'
  }),

  age: Joi.number().integer().min(18).max(120).required().messages({
    'number.base': 'Age must be a number',
    'number.integer': 'Age must be an integer',
    'number.min': 'Age must be at least 18',
    'number.max': 'Age must not exceed 120',
    'any.required': 'Age is required'
  }),

  gender: Joi.string().valid('male', 'female', 'other').required().messages({
    'any.only': 'Gender must be male, female, or other',
    'any.required': 'Gender is required'
  }),

  bio: Joi.string().max(500).optional().messages({
    'string.max': 'Bio must not exceed 500 characters'
  }),

  latitude: Joi.number().min(-90).max(90).optional().messages({
    'number.min': 'Latitude must be between -90 and 90',
    'number.max': 'Latitude must be between -90 and 90'
  }),

  longitude: Joi.number().min(-180).max(180).optional().messages({
    'number.min': 'Longitude must be between -180 and 180',
    'number.max': 'Longitude must be between -180 and 180'
  }),

  page: Joi.number().integer().min(1).default(1).messages({
    'number.min': 'Page must be at least 1'
  }),

  limit: Joi.number().integer().min(1).max(50).default(10).messages({
    'number.min': 'Limit must be at least 1',
    'number.max': 'Limit must not exceed 50'
  }),

  maxDistance: Joi.number().integer().min(1).max(500).optional().messages({
    'number.min': 'Maximum distance must be at least 1 km',
    'number.max': 'Maximum distance must not exceed 500 km'
  })
};

// Auth validation schemas
export const authSchemas = {
  register: Joi.object({
    email: commonSchemas.email,
    password: commonSchemas.password,
    name: commonSchemas.name,
    age: commonSchemas.age,
    gender: commonSchemas.gender,
    bio: commonSchemas.bio
  }),

  login: Joi.object({
    email: commonSchemas.email,
    password: Joi.string().required().messages({
      'any.required': 'Password is required'
    })
  }),

  refreshToken: Joi.object({
    refreshToken: Joi.string().required().messages({
      'any.required': 'Refresh token is required'
    })
  }),

  forgotPassword: Joi.object({
    email: commonSchemas.email
  }),

  resetPassword: Joi.object({
    token: Joi.string().required().messages({
      'any.required': 'Reset token is required'
    }),
    newPassword: commonSchemas.password
  }),

  verifyEmail: Joi.object({
    token: Joi.string().required().messages({
      'any.required': 'Verification token is required'
    })
  })
};

// Profile validation schemas
export const profileSchemas = {
  create: Joi.object({
    name: commonSchemas.name,
    age: commonSchemas.age,
    gender: commonSchemas.gender,
    bio: commonSchemas.bio,
    latitude: commonSchemas.latitude,
    longitude: commonSchemas.longitude,
    preferences: Joi.object({
      ageRange: Joi.object({
        min: Joi.number().integer().min(18).max(120).required(),
        max: Joi.number().integer().min(18).max(120).required()
      }).custom((value, helpers) => {
        if (value.min >= value.max) {
          return helpers.error('custom.ageRange');
        }
        return value;
      }).messages({
        'custom.ageRange': 'Minimum age must be less than maximum age'
      }),
      maxDistance: commonSchemas.maxDistance,
      interests: Joi.array().items(Joi.string().max(50)).max(10).optional().messages({
        'array.max': 'Cannot have more than 10 interests'
      })
    }).optional()
  }),

  update: Joi.object({
    name: Joi.string().min(2).max(50).trim().optional(),
    age: Joi.number().integer().min(18).max(120).optional(),
    gender: Joi.string().valid('male', 'female', 'other').optional(),
    bio: Joi.string().max(500).optional(),
    latitude: commonSchemas.latitude,
    longitude: commonSchemas.longitude
  }),

  updatePreferences: Joi.object({
    ageRange: Joi.object({
      min: Joi.number().integer().min(18).max(120).required(),
      max: Joi.number().integer().min(18).max(120).required()
    }).custom((value, helpers) => {
      if (value.min >= value.max) {
        return helpers.error('custom.ageRange');
      }
      return value;
    }).messages({
      'custom.ageRange': 'Minimum age must be less than maximum age'
    }),
    maxDistance: commonSchemas.maxDistance,
    interests: Joi.array().items(Joi.string().max(50)).max(10).optional().messages({
      'array.max': 'Cannot have more than 10 interests'
    })
  })
};

// Message validation schemas
export const messageSchemas = {
  send: Joi.object({
    matchId: commonSchemas.id,
    content: Joi.string().min(1).max(1000).trim().required().messages({
      'string.min': 'Message cannot be empty',
      'string.max': 'Message must not exceed 1000 characters',
      'any.required': 'Message content is required'
    }),
    messageType: Joi.string().valid('text', 'voice').default('text').messages({
      'any.only': 'Message type must be text or voice'
    })
  }),

  list: Joi.object({
    matchId: commonSchemas.id,
    page: commonSchemas.page,
    limit: commonSchemas.limit
  })
};

// Match validation schemas
export const matchSchemas = {
  swipe: Joi.object({
    targetUserId: commonSchemas.id,
    action: Joi.string().valid('like', 'pass', 'superlike').required().messages({
      'any.only': 'Action must be like, pass, or superlike',
      'any.required': 'Action is required'
    })
  }),

  getMatches: Joi.object({
    page: commonSchemas.page,
    limit: commonSchemas.limit
  }),

  getPotentialMatches: Joi.object({
    page: commonSchemas.page,
    limit: commonSchemas.limit,
    filters: Joi.object({
      ageRange: Joi.object({
        min: Joi.number().integer().min(18).max(120),
        max: Joi.number().integer().min(18).max(120)
      }).optional(),
      maxDistance: commonSchemas.maxDistance,
      interests: Joi.array().items(Joi.string().max(50)).optional()
    }).optional()
  })
};

// Voice validation schemas
export const voiceSchemas = {
  uploadProfile: Joi.object({
    audioData: Joi.binary().required().messages({
      'any.required': 'Audio data is required'
    }),
    language: Joi.string().valid('en', 'es', 'fr', 'de', 'it', 'pt').default('es').messages({
      'any.only': 'Language must be one of: en, es, fr, de, it, pt'
    })
  }),

  voiceMessage: Joi.object({
    audioData: Joi.binary().required().messages({
      'any.required': 'Audio data is required'
    }),
    matchId: commonSchemas.id,
    duration: Joi.number().min(1).max(300).optional().messages({
      'number.min': 'Audio duration must be at least 1 second',
      'number.max': 'Audio duration must not exceed 300 seconds'
    })
  })
};

export class ValidationMiddleware {
  /**
   * Validate request body against a Joi schema
   */
  static validate = (schema: Joi.ObjectSchema, source: 'body' | 'query' | 'params' = 'body') => {
    return (req: Request, res: Response, next: NextFunction): void => {
      const data = req[source];
      const { error, value } = schema.validate(data, {
        abortEarly: false, // Return all errors
        stripUnknown: true, // Remove unknown fields
        convert: true // Convert types
      });

      if (error) {
        const errors = error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message,
          value: detail.context?.value
        }));

        const accessibilityMessage = `Error de validación: ${error.details.map(d => d.message).join(', ')}`;
        
        throw new ValidationError(
          'Validation failed',
          accessibilityMessage,
          errors
        );
      }

      // Replace the original data with validated and cleaned data
      req[source] = value;
      next();
    };
  };

  /**
   * Validate multiple sources (body, params, query)
   */
  static validateMultiple = (validations: Array<{
    schema: Joi.ObjectSchema;
    source: 'body' | 'query' | 'params';
  }>) => {
    return (req: Request, res: Response, next: NextFunction): void => {
      const allErrors: any[] = [];

      validations.forEach(({ schema, source }) => {
        const data = req[source];
        const { error, value } = schema.validate(data, {
          abortEarly: false,
          stripUnknown: true,
          convert: true
        });

        if (error) {
          error.details.forEach(detail => {
            allErrors.push({
              field: `${source}.${detail.path.join('.')}`,
              message: detail.message,
              value: detail.context?.value
            });
          });
        } else {
          req[source] = value;
        }
      });

      if (allErrors.length > 0) {
        const accessibilityMessage = `Error de validación: ${allErrors.map(e => e.message).join(', ')}`;
        
        throw new ValidationError(
          'Validation failed',
          accessibilityMessage,
          allErrors
        );
      }

      next();
    };
  };

  /**
   * File upload validation
   */
  static validateFile = (options: {
    maxSize?: number; // in bytes
    allowedTypes?: string[];
    required?: boolean;
  } = {}) => {
    const {
      maxSize = 5 * 1024 * 1024, // 5MB default
      allowedTypes = ['audio/wav', 'audio/mp3', 'audio/mpeg', 'audio/ogg'],
      required = false
    } = options;

    return (req: Request, res: Response, next: NextFunction): void => {
      const file = req.file;

      if (!file && required) {
        throw new ValidationError(
          'File is required',
          'Se requiere un archivo',
          []
        );
      }

      if (file) {
        // Check file type
        if (!allowedTypes.includes(file.mimetype)) {
        throw new ValidationError(
          `Invalid file type. Allowed types: ${allowedTypes.join(', ')}`,
          `Tipo de archivo no válido. Tipos permitidos: ${allowedTypes.join(', ')}`,
          []
        );
        }

        // Check file size
        if (file.size > maxSize) {
          const sizeMB = Math.round(maxSize / (1024 * 1024));
        throw new ValidationError(
          `File too large. Maximum size: ${sizeMB}MB`,
          `Archivo demasiado grande. Tamaño máximo: ${sizeMB}MB`,
          []
        );
        }
      }

      next();
    };
  };

  /**
   * Pagination validation
   */
  static validatePagination = () => {
    return ValidationMiddleware.validate(
      Joi.object({
        page: commonSchemas.page,
        limit: commonSchemas.limit
      }),
      'query'
    );
  };

  /**
   * ID parameter validation
   */
  static validateId = () => {
    return ValidationMiddleware.validate(
      Joi.object({
        id: commonSchemas.id
      }),
      'params'
    );
  };

  /**
   * Sanitize input to prevent XSS
   */
  static sanitizeInput = (req: Request, res: Response, next: NextFunction): void => {
    const sanitizeString = (str: string): string => {
      return str
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+\s*=/gi, '');
    };

    const sanitizeObject = (obj: any): any => {
      if (typeof obj === 'string') {
        return sanitizeString(obj);
      }
      
      if (Array.isArray(obj)) {
        return obj.map(sanitizeObject);
      }
      
      if (typeof obj === 'object' && obj !== null) {
        const sanitized: any = {};
        for (const [key, value] of Object.entries(obj)) {
          sanitized[key] = sanitizeObject(value);
        }
        return sanitized;
      }
      
      return obj;
    };

    req.body = sanitizeObject(req.body);
    req.query = sanitizeObject(req.query);
    req.params = sanitizeObject(req.params);

    next();
  };
}