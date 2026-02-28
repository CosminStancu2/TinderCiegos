import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../types';

export class AccessibilityMiddleware {
  public static addAccessibilityHeaders = (req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('X-Accessibility-Enabled', 'true');
    res.setHeader('X-Screen-Reader-Compatible', 'true');
    res.setHeader('X-Voice-Interface-Supported', 'true');
    next();
  };

  public static formatResponse = (req: Request, res: Response, next: NextFunction): void => {
    const originalJson = res.json;
    
    res.json = function(data: ApiResponse) {
      if (!data.accessibility) {
        data.accessibility = {
          screenReader: ''
        };
      }

      if (!data.accessibility.screenReader && data.message) {
        data.accessibility.screenReader = data.message;
      }

      if (req.headers['x-screen-reader'] === 'true') {
        const simplifiedResponse = {
          success: data.success,
          message: data.accessibility?.screenReader || data.message || 'Operación completada',
          accessibility: data.accessibility
        };
        return originalJson.call(this, simplifiedResponse);
      }

      return originalJson.call(this, data);
    };

    next();
  };

  public static voiceNavigationSupport = (req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('X-Voice-Commands', 'true');
    res.setHeader('X-Speech-To-Text', 'true');
    res.setHeader('X-Text-To-Speech', 'true');
    next();
  };
}