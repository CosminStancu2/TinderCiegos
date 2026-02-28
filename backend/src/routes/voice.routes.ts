import { Router } from 'express';
import { VoiceController } from '../controllers/voice.controller';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { upload } from '../middleware/upload.middleware';

const router = Router();

router.post('/profile',
  AuthMiddleware.authenticate,
  upload.single('audio'),
  VoiceController.uploadVoiceProfile
);

router.post('/speech-to-text',
  AuthMiddleware.authenticate,
  upload.single('audio'),
  VoiceController.speechToText
);

router.post('/text-to-speech',
  AuthMiddleware.authenticate,
  VoiceController.textToSpeech
);

export { router as voiceRoutes };