import { Router } from 'express';
import { HealthCheckMiddleware } from '../middleware/health.middleware';

const router = Router();

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Comprehensive health check
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: System is healthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       503:
 *         description: System is unhealthy
 */
router.get('/', HealthCheckMiddleware.healthCheck);

/**
 * @swagger
 * /api/health/live:
 *   get:
 *     summary: Liveness probe (Kubernetes)
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is alive
 */
router.get('/live', HealthCheckMiddleware.livenessProbe);

/**
 * @swagger
 * /api/health/ready:
 *   get:
 *     summary: Readiness probe (Kubernetes)
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is ready
 *       503:
 *         description: Service is not ready
 */
router.get('/ready', HealthCheckMiddleware.readinessProbe);

/**
 * @swagger
 * /api/health/status:
 *   get:
 *     summary: Detailed service status
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service status retrieved
 */
router.get('/status', HealthCheckMiddleware.serviceStatus);

export { router as healthRoutes };