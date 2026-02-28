import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { ValidationMiddleware } from '../middleware/validation.middleware';
import { ErrorHandlerMiddleware } from '../middleware/error.middleware';
import { authSchemas } from '../middleware/validation.middleware';
import { rateLimiters } from '../middleware/rate-limit.middleware';
import { ResponseMiddleware } from '../middleware/response.middleware';

const router = Router();

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, name, age, gender]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 8
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 50
 *               age:
 *                 type: integer
 *                 minimum: 18
 *                 maximum: 120
 *               gender:
 *                 type: string
 *                 enum: [male, female, other]
 *               bio:
 *                 type: string
 *                 maxLength: 500
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post('/register',
  rateLimiters.auth,
  ValidationMiddleware.validate(authSchemas.register),
  ErrorHandlerMiddleware.asyncHandler(AuthController.register)
);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Authenticate user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post('/login',
  rateLimiters.auth,
  ValidationMiddleware.validate(authSchemas.login),
  ErrorHandlerMiddleware.asyncHandler(AuthController.login)
);

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Token refreshed successfully
 */
router.post('/refresh',
  rateLimiters.auth,
  ValidationMiddleware.validate(authSchemas.refreshToken),
  ErrorHandlerMiddleware.asyncHandler(AuthController.refreshToken)
);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout user and revoke tokens
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful
 */
router.post('/logout',
  AuthMiddleware.authenticate,
  ErrorHandlerMiddleware.asyncHandler(AuthController.logout)
);

export { router as authRoutes };