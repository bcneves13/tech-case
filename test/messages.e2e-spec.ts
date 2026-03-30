/**
 * E2E tests require DynamoDB Local running (e.g. `docker compose up -d dynamodb-local`).
 * Environment defaults are set in [e2e-setup.js](./e2e-setup.js).
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { MessageStatus } from '../src/messages/entities/message.entity';

type TokenBody = { access_token: string };
type MessageBody = { id: string; status: string };

describe('Messages API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication({ bufferLogs: true });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('full message lifecycle with JWT', async () => {
    const username = `e2e_${randomUUID().slice(0, 8)}`;
    const password = 'e2e-password-123';

    const reg = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ username, password })
      .expect(201);

    const regBody = reg.body as TokenBody;
    const token = regBody.access_token;
    expect(token).toBeDefined();

    const createRes = await request(app.getHttpServer())
      .post('/messages')
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'Hello E2E', sender: username })
      .expect(201);

    const created = createRes.body as MessageBody;
    const id = created.id;
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(created.status).toBe(MessageStatus.SENT);

    const one = await request(app.getHttpServer())
      .get(`/messages/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect((one.body as MessageBody).id).toBe(id);

    const bySender = await request(app.getHttpServer())
      .get('/messages')
      .query({ sender: username })
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    const bySenderList = bySender.body as MessageBody[];
    expect(Array.isArray(bySenderList)).toBe(true);
    expect(bySenderList.some((m) => m.id === id)).toBe(true);

    const patched = await request(app.getHttpServer())
      .patch(`/messages/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: MessageStatus.READ })
      .expect(200);
    expect((patched.body as MessageBody).status).toBe(MessageStatus.READ);

    const start = '2000-01-01T00:00:00.000Z';
    const end = '2099-12-31T23:59:59.999Z';
    const byPeriod = await request(app.getHttpServer())
      .get('/messages')
      .query({ startDate: start, endDate: end })
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    const byPeriodList = byPeriod.body as MessageBody[];
    expect(Array.isArray(byPeriodList)).toBe(true);
    expect(byPeriodList.some((m) => m.id === id)).toBe(true);
  });

  it('rejects messages without JWT', async () => {
    await request(app.getHttpServer())
      .get('/messages')
      .query({ sender: 'any' })
      .expect(401);
  });
});
