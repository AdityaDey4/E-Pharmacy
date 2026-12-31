import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

// Needs the databases from docker-compose.yml to be running.
describe('Health (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('reports both databases as up', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      status: 'success',
      message: 'Service is healthy',
      data: { postgres: 'up', mongodb: 'up' },
    });
  });

  it('uses the error envelope for unknown routes', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ status: 'error', data: [] });
  });

  it('allows the frontend origin with cookies and sets security headers', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:5173');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('serves the API documentation', async () => {
    const res = await request(app.getHttpServer()).get('/api-doc-json');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty(['paths', '/api/v1/health']);
  });
});
