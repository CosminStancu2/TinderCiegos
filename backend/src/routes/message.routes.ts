import { Router } from 'express';
import { MessageController } from '../controllers/message.controller';
import { AuthMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.get('/conversations', AuthMiddleware.authenticate, MessageController.getConversations);

router.get('/:matchId/messages', AuthMiddleware.authenticate, MessageController.getMessages);

router.post('/:matchId/messages', AuthMiddleware.authenticate, MessageController.sendMessage);

router.put('/:matchId/read', AuthMiddleware.authenticate, MessageController.markAsRead);

router.delete('/:messageId', AuthMiddleware.authenticate, MessageController.deleteMessage);

export { router as messageRoutes };
