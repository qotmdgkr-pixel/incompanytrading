import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const uploadDir = join(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
  if (!existsSync(uploadDir)) mkdirSync(uploadDir, { recursive: true });

  // CORS — 로컬 + GitHub Pages + 커스텀 도메인 동시 허용
  const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:4173',
    process.env.FRONTEND_URL,
  ].filter(Boolean);

  app.enableCors({
    origin: (origin, callback) => {
      // origin 없는 경우 (모바일 앱, Postman 등) 허용
      if (!origin) return callback(null, true);
      // GitHub Pages 패턴 허용 (*.github.io)
      if (origin.endsWith('.github.io') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      callback(new Error(`CORS: ${origin} 차단됨`));
    },
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: false }),
  );

  app.useStaticAssets(uploadDir, { prefix: '/uploads' });

  // Render 헬스체크 엔드포인트
  const httpAdapter = app.getHttpAdapter();
  httpAdapter.get('/health', (_req, res: any) => res.json({ status: 'ok' }));

  const port = process.env.PORT || 3000;
  await app.listen(port, '0.0.0.0');
  console.log(`Backend running on port ${port}`);
}

bootstrap();
