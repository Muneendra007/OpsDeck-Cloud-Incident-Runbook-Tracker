import request from 'supertest';
import { createApp } from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';
import { env } from '../../src/config/env.js';
import { Counter } from '../../src/models/Counter.js';
import { Incident } from '../../src/models/Incident.js';
import { Runbook } from '../../src/models/Runbook.js';
import { Service } from '../../src/models/Service.js';
import { User } from '../../src/models/User.js';

export const app = createApp();

export async function connectTestDb() {
  process.env.NODE_ENV = 'test';
  await connectDatabase(env.mongoTestUri);
}

export async function clearDatabase() {
  await Promise.all([
    Incident.deleteMany({}),
    Runbook.deleteMany({}),
    Service.deleteMany({}),
    User.deleteMany({}),
    Counter.deleteMany({}),
  ]);
}

export async function teardownTestDb() {
  await clearDatabase();
  await disconnectDatabase();
}

export async function createAuthenticatedUser(overrides = {}) {
  const payload = {
    name: overrides.name || 'Test Responder',
    email: overrides.email || 'responder@opsdeck.test',
    password: overrides.password || 'StrongPass123!',
  };

  const res = await request(app).post('/api/v1/auth/register').send(payload);
  return {
    token: res.body.data.token,
    user: res.body.data.user,
  };
}
