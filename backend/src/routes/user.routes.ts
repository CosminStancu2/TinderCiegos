import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { ValidationMiddleware } from '../middleware/validation.middleware';
import { ErrorHandlerMiddleware } from '../middleware/error.middleware';
import { profileSchemas, commonSchemas } from '../middleware/validation.middleware';
import { rateLimiters } from '../middleware/rate-limit.middleware';
import Joi from 'joi';

const router = Router();

// All user routes require authentication
router.use(AuthMiddleware.authenticate);

/**
 * @swagger
 * /api/users/profile:
 *   get:
 *     summary: Get user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.get('/profile',
  ErrorHandlerMiddleware.asyncHandler(UserController.getProfile)
);

/**
 * @swagger
 * /api/users/profile:
 *   put:
 *     summary: Update user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Profile'
 *     responses:
 *       200:
 *         description: Profile updated successfully
 */
router.put('/profile',
  rateLimiters.profileUpdate,
  ValidationMiddleware.validate(profileSchemas.update),
  ErrorHandlerMiddleware.asyncHandler(UserController.updateProfile)
);

/**
 * @swagger
 * /api/users/preferences:
 *   put:
 *     summary: Update user preferences
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Preferences'
 *     responses:
 *       200:
 *         description: Preferences updated successfully
 */
router.put('/preferences',
  rateLimiters.profileUpdate,
  ValidationMiddleware.validate(profileSchemas.updatePreferences),
  ErrorHandlerMiddleware.asyncHandler(UserController.updatePreferences)
);

/**
 * @swagger
 * /api/users/discover:
 *   get:
 *     summary: Discover potential matches
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *     responses:
 *       200:
 *         description: Potential matches retrieved
 */
router.get('/discover',
  ValidationMiddleware.validatePagination(),
  ErrorHandlerMiddleware.asyncHandler(UserController.discoverUsers)
);

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     summary: Get user by ID
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: User retrieved successfully
 */
router.get('/:id',
  ValidationMiddleware.validateId(),
  ErrorHandlerMiddleware.asyncHandler(UserController.getUserById)
);

/**
 * @swagger
 * /api/users/{id}/swipe:
 *   post:
 *     summary: Swipe on user (like/pass/superlike)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [action]
 *             properties:
 *               action:
 *                 type: string
 *                 enum: [like, pass, superlike]
 *     responses:
 *       200:
 *         description: Swipe recorded
 */
router.post('/:id/swipe',
  ValidationMiddleware.validateId(),
  ValidationMiddleware.validate(
    Joi.object({
      action: Joi.string().valid('like', 'pass', 'superlike').required()
    })
  ),
  ErrorHandlerMiddleware.asyncHandler(UserController.swipeUser)
);

export { router as userRoutes };