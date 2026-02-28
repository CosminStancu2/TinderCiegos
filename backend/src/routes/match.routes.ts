import { Router } from 'express';
import { MatchController } from '../controllers/match.controller';
import { AuthMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.get('/',
  AuthMiddleware.authenticate,
  MatchController.getMatches
);

router.post('/:profileId/like',
  AuthMiddleware.authenticate,
  MatchController.likeProfile
);

router.post('/:profileId/reject',
  AuthMiddleware.authenticate,
  MatchController.rejectProfile
);

export { router as matchRoutes };