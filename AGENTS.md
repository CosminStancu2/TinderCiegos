# AGENTS.md

## Project Overview
Voice-first dating application for blind/visually impaired users. Node.js/Express backend + Angular 21 frontend.

## Build/Development Commands

### Backend
```bash
cd backend
npm run dev          # nodemon + ts-node (development)
npm run build        # Compile TypeScript
npm start            # Run production (node dist/index.js)
npm test            # No test framework configured yet
npm run security-test  # npm audit + eslint
npx tsc --noEmit    # TypeScript type check
npx eslint src --ext .ts  # Lint backend code
```

### Frontend
```bash
cd frontend
npm start            # ng serve (localhost:4200)
npm run build       # Production build
npm run watch       # Dev watch mode
npm test            # Vitest unit tests (runs all tests)
```

### Running Single Tests (Frontend/Vitest)
```bash
# Run specific test file
npx vitest run src/app/services/voice-interface.service.spec.ts

# Run tests with watch mode
npx vitest src/app/services/voice-interface.service.spec.ts --watch

# Run tests matching pattern
npx vitest run --testNamePattern "Command Parsing"

# Run with coverage
npx vitest run --coverage
```

### Database (Prisma)
```bash
cd backend
npm run db:generate  # Generate Prisma client
npm run db:push     # Push schema to database
npm run db:migrate  # Run migrations
npm run db:studio   # Open Prisma Studio
npm run db:seed     # Seed test data
```

## Code Style

### TypeScript
- **Backend**: ES2020, CommonJS, strict mode
- **Frontend**: ES2022, Angular strict mode
- **Path alias**: Use `@/*` to import from `src/*`

### Import Order (strict)
```typescript
// 1. External libraries (alphabetical)
import express from 'express';
import cors from 'cors';

// 2. Angular core (if frontend)
import { Component, OnInit } from '@angular/core';

// 3. Internal services (alphabetical, use @ alias)
import { AuthService } from '@/services/auth.service';
import { VoiceInterfaceService } from '@/services/voice-interface.service';

// 4. Internal components/pipes (alphabetical)
import { ChatComponent } from '@/components/chat.component';
```

### Naming Conventions
| Type | Convention | Example |
|------|------------|---------|
| Files | kebab-case | `chat-interface.component.ts` |
| Classes | PascalCase | `ChatInterfaceComponent` |
| Services | `.service.ts` suffix | `user.service.ts` |
| Routes | `.routes.ts` suffix | `auth.routes.ts` |
| Variables/Functions | camelCase | `getUserProfile()` |
| Constants | UPPER_SNAKE_CASE | `MAX_FILE_SIZE` |
| Interfaces/Types | PascalCase | `UserProfile`, `VoiceCommand` |
| Enums | PascalCase | `MatchStatus.PENDING` |

### Error Handling

**Backend (Express):**
```typescript
register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await this.authService.createUser(userData);
    res.status(201).json({
      success: true,
      data: result,
      accessibility: { screenReader: 'Usuario creado exitosamente' }
    });
  } catch (error) {
    next(error);
  }
};
```

**Frontend (Angular):**
```typescript
this.authService.login(loginData).pipe(
  catchError(error => {
    const msg = this.accessibility.formatErrorForScreenReader(error);
    this.voiceService.speak(msg);
    return throwError(() => error);
  })
).subscribe();
```

## Accessibility Requirements (Critical)
- Screen reader announcements for ALL user actions via `aria-live` regions
- Voice commands for navigation and actions
- ARIA labels + semantic HTML mandatory
- Keyboard navigation required for all features
- Haptic feedback patterns for success/error/notification
- Text-to-speech for voice bio and messages

## Component Architecture (Angular)
- Standalone components with explicit imports only
- Lifecycle hooks: `OnInit`, `OnDestroy` for all components
- ALWAYS clean up subscriptions in `ngOnDestroy` to prevent memory leaks
- Use `take(1)` or `takeUntilDestroyed()` for one-time subscriptions
- Dependency injection for services, separate presentation from business logic

**Example:**
```typescript
@Component({
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  selector: 'app-chat',
  templateUrl: './chat.component.html'
})
export class ChatComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  ngOnInit(): void {
    this.messages$.pipe(takeUntil(this.destroy$)).subscribe();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

## API Patterns
- RESTful endpoints with consistent URL structure
- Response format: `{ success: boolean, data: any, accessibility?: { screenReader: string } }`
- Proper HTTP status codes (200, 201, 400, 401, 404, 500)
- Middleware for auth, validation, error handling
- Security: helmet, cors, rate limiting enabled
- Socket.io for real-time voice chat

## Security Guidelines
- JWT with refresh tokens for authentication
- bcryptjs for password hashing (never store plain text)
- express-validator for input validation/sanitization
- NEVER log passwords, tokens, or voice data
- CORS configured for specific origins only

## Database (MySQL/Prisma)
- Use Prisma ORM with TypeScript
- Proper indexing on frequently queried columns
- Soft deletes where appropriate
- Transactions for data consistency
- Separate user/profile data for privacy

## Prettier Configuration
```json
{
  "printWidth": 100,
  "singleQuote": true,
  "trailingComma": "es5",
  "overrides": [
    { "files": "*.html", "options": { "parser": "angular" } }
  ]
}
```

## ESLint (Backend)
```bash
npx eslint src --ext .ts --fix  # Auto-fix issues
npx eslint src --ext .ts --max-warnings 0  # Fail on warnings
```

## Voice Commands (Frontend Service)
The `VoiceInterfaceService` handles all voice interactions:
- Speech recognition (Web Speech API)
- Text-to-speech (SpeechSynthesis)
- Command parsing with 60+ Spanish voice commands

**Test Coverage:**
- 90 tests in `voice-interface.service.spec.ts`
- Run: `npx vitest run src/app/services/voice-interface.service.spec.ts`

## Code Review Checklist
Before submitting PR:
- [ ] Accessibility features implemented (screen reader, voice commands)
- [ ] Voice commands have proper error handling
- [ ] TypeScript strict mode compliance (no `any`, proper types)
- [ ] Security best practices followed
- [ ] API responses follow `{ success, data, accessibility }` pattern
- [ ] Subscriptions cleaned up in `ngOnDestroy`
- [ ] No console.log statements (use proper logger)
- [ ] Tests pass: `npx vitest run`

## Common Issues
- **Backend won't start**: Check MySQL is running and `.env` is configured
- **Frontend build fails**: Run `npm install` first
- **Voice commands not working**: Browser must support Web Speech API (Chrome/Edge)
- **Tests fail**: Ensure `vitest.setup.ts` is loaded (frontend tests need jsdom)
