import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Application } from 'express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'TinderCiegos API',
      version: '1.0.0',
      description: `
        TinderCiegos is a voice-first dating application designed specifically for blind and visually impaired users.
        
        ## Accessibility Features
        - All endpoints return screen reader-friendly responses
        - Voice navigation support through custom headers
        - Comprehensive error messages for assistive technologies
        - Structured data formats optimized for screen readers
        
        ## Voice Interface
        Use the \`X-Voice-Interface: true\` header to enable voice-specific responses.
        `,
      contact: {
        name: 'TinderCiegos Support',
        email: 'support@tinderciegos.com',
        url: 'https://tinderciegos.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: process.env.API_BASE_URL || 'http://localhost:3000',
        description: 'Development server'
      },
      {
        url: 'https://api.tinderciegos.com',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        ApiResponse: {
          type: 'object',
          required: ['success', 'message', 'accessibility'],
          properties: {
            success: {
              type: 'boolean',
              description: 'Indicates if the request was successful'
            },
            message: {
              type: 'string',
              description: 'Human-readable message'
            },
            data: {
              type: 'object',
              description: 'Response data (if successful)'
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer' },
                limit: { type: 'integer' },
                total: { type: 'integer' },
                totalPages: { type: 'integer' },
                hasNext: { type: 'boolean' },
                hasPrev: { type: 'boolean' }
              }
            },
            accessibility: {
              type: 'object',
              required: ['screenReader'],
              properties: {
                screenReader: {
                  type: 'string',
                  description: 'Screen reader friendly message'
                },
                voiceInstructions: {
                  type: 'string',
                  description: 'Voice navigation instructions'
                }
              }
            },
            metadata: {
              type: 'object',
              properties: {
                timestamp: { type: 'string' },
                version: { type: 'string' },
                requestId: { type: 'string' }
              }
            }
          }
        },
        Error: {
          type: 'object',
          required: ['success', 'message', 'accessibility'],
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                errors: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      field: { type: 'string' },
                      message: { type: 'string' }
                    }
                  }
                }
              }
            },
            accessibility: {
              type: 'object',
              required: ['screenReader'],
              properties: {
                screenReader: { type: 'string' }
              }
            }
          }
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            email: { type: 'string', format: 'email' },
            profile: { $ref: '#/components/schemas/Profile' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        Profile: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            age: { type: 'integer' },
            gender: { type: 'string', enum: ['male', 'female', 'other'] },
            bio: { type: 'string' },
            location: {
              type: 'object',
              properties: {
                latitude: { type: 'number' },
                longitude: { type: 'number' }
              }
            },
            preferences: { $ref: '#/components/schemas/Preferences' },
            voiceProfile: { type: 'string' },
            isVerified: { type: 'boolean' },
            isActive: { type: 'boolean' }
          }
        },
        Preferences: {
          type: 'object',
          properties: {
            ageRange: {
              type: 'object',
              properties: {
                min: { type: 'integer' },
                max: { type: 'integer' }
              }
            },
            maxDistance: { type: 'integer' },
            interests: {
              type: 'array',
              items: { type: 'string' }
            }
          }
        },
        Message: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            matchId: { type: 'string', format: 'uuid' },
            senderId: { type: 'string', format: 'uuid' },
            content: { type: 'string' },
            messageType: { type: 'string', enum: ['text', 'voice'] },
            isRead: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Match: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            user1Id: { type: 'string', format: 'uuid' },
            user2Id: { type: 'string', format: 'uuid' },
            matchedAt: { type: 'string', format: 'date-time' },
            lastMessage: { $ref: '#/components/schemas/Message' },
            unreadCount: { type: 'integer' }
          }
        },
        AuthTokens: {
          type: 'object',
          required: ['accessToken', 'refreshToken'],
          properties: {
            accessToken: { type: 'string' },
            refreshToken: { type: 'string' },
            expiresIn: { type: 'integer' }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ],
    tags: [
      {
        name: 'Authentication',
        description: 'User authentication and authorization endpoints'
      },
      {
        name: 'Users',
        description: 'User profile management endpoints'
      },
      {
        name: 'Matches',
        description: 'Match management and discovery endpoints'
      },
      {
        name: 'Messages',
        description: 'Messaging and communication endpoints'
      },
      {
        name: 'Voice',
        description: 'Voice profile and audio processing endpoints'
      }
    ]
  },
  apis: [
    './src/routes/*.ts',
    './src/controllers/*.ts',
    './src/index.ts'
  ]
};

export const specs = swaggerJsdoc(options);

export const setupSwagger = (app: Application): void => {
  // Swagger UI configuration
  const swaggerUiOptions = {
    customCss: `
      .swagger-ui .topbar { display: none }
      .swagger-ui .info { margin: 20px 0 }
      .swagger-ui .info .title { color: #e91e63 }
    `,
    customSiteTitle: 'TinderCiegos API Documentation',
    customfavIcon: '/favicon.ico',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      showExtensions: true,
      showCommonExtensions: true,
      docExpansion: 'none',
      defaultModelsExpandDepth: 2,
      defaultModelExpandDepth: 2
    }
  };

  // Swagger documentation endpoint
  app.use('/api-docs', swaggerUi.serve);
  app.get('/api-docs', swaggerUi.setup(specs, swaggerUiOptions));

  // JSON specification endpoint
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(specs);
  });

  // Health check for documentation
  app.get('/api-docs/health', (req, res) => {
    res.json({
      success: true,
      message: 'API Documentation is available',
      urls: {
        swaggerUI: '/api-docs',
        jsonSpec: '/api-docs.json'
      },
      accessibility: {
        screenReader: 'Documentación de la API disponible'
      }
    });
  });
};

// Swagger annotations helper
export const SwaggerAnnotations = {
  /**
   * Authentication endpoints
   */
  auth: {
    register: {
      summary: 'Register a new user',
      description: 'Create a new user account with email and password. Voice biometric profile will be created during registration.',
      tags: ['Authentication'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'password', 'name', 'age', 'gender'],
              properties: {
                email: { type: 'string', format: 'email' },
                password: { type: 'string', minLength: 8 },
                name: { type: 'string', minLength: 2, maxLength: 50 },
                age: { type: 'integer', minimum: 18, maximum: 120 },
                gender: { type: 'string', enum: ['male', 'female', 'other'] },
                bio: { type: 'string', maxLength: 500 }
              }
            }
          }
        }
      },
      responses: {
        201: {
          description: 'User registered successfully',
          content: {
            'application/json': {
              schema: {
                allOf: [
                  { $ref: '#/components/schemas/ApiResponse' },
                  {
                    properties: {
                      data: {
                        type: 'object',
                        properties: {
                          user: { $ref: '#/components/schemas/User' },
                          tokens: { $ref: '#/components/schemas/AuthTokens' }
                        }
                      }
                    }
                  }
                ]
              }
            }
          }
        }
      }
    },

    login: {
      summary: 'Authenticate user',
      description: 'Authenticate user with email and password. Returns JWT tokens for subsequent requests.',
      tags: ['Authentication'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'password'],
              properties: {
                email: { type: 'string', format: 'email' },
                password: { type: 'string' }
              }
            }
          }
        }
      },
      responses: {
        200: {
          description: 'Login successful',
          content: {
            'application/json': {
              schema: {
                allOf: [
                  { $ref: '#/components/schemas/ApiResponse' },
                  {
                    properties: {
                      data: {
                        type: 'object',
                        properties: {
                          user: { $ref: '#/components/schemas/User' },
                          tokens: { $ref: '#/components/schemas/AuthTokens' }
                        }
                      }
                    }
                  }
                ]
              }
            }
          }
        }
      }
    }
  },

  /**
   * User profile endpoints
   */
  users: {
    getProfile: {
      summary: 'Get user profile',
      description: 'Retrieve the authenticated user\'s profile information including preferences and voice data.',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Profile retrieved successfully',
          content: {
            'application/json': {
              schema: {
                allOf: [
                  { $ref: '#/components/schemas/ApiResponse' },
                  {
                    properties: {
                      data: {
                        properties: {
                          user: { $ref: '#/components/schemas/User' },
                          profile: { $ref: '#/components/schemas/Profile' }
                        }
                      }
                    }
                  }
                ]
              }
            }
          }
        }
      }
    }
  },

  /**
   * Common responses
   */
  responses: {
    unauthorized: {
      description: 'Unauthorized - Invalid or missing authentication token',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' }
        }
      }
    },

    forbidden: {
      description: 'Forbidden - User does not have required permissions',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' }
        }
      }
    },

    notFound: {
      description: 'Resource not found',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' }
        }
      }
    },

    validationError: {
      description: 'Validation error - Invalid input data',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' }
        }
      }
    },

    rateLimited: {
      description: 'Too many requests - Rate limit exceeded',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' }
        }
      }
    },

    serverError: {
      description: 'Internal server error',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' }
        }
      }
    }
  }
};