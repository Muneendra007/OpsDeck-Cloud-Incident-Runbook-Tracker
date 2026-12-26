import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  app,
  clearDatabase,
  connectTestDb,
  createAuthenticatedUser,
  teardownTestDb,
} from './helpers/testSetup.js';

describe('OpsDeck Core Workflows', () => {
  let token;

  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    await clearDatabase();
    const auth = await createAuthenticatedUser();
    token = auth.token;
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  const authHeader = () => ({ Authorization: `Bearer ${token}` });

  it('prevents duplicate email registration and rejects bad login credentials', async () => {
    const duplicateRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Duplicate User',
      email: 'responder@opsdeck.test',
      password: 'StrongPass123!',
    });
    expect(duplicateRes.status).toBe(409);
    expect(duplicateRes.body.error.code).toBe('EMAIL_IN_USE');

    const badLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'responder@opsdeck.test',
      password: 'WrongPassword!',
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.error.code).toBe('INVALID_CREDENTIALS');

    const meRes = await request(app).get('/api/v1/auth/me').set(authHeader());
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('responder@opsdeck.test');
  });

  it('enforces service uniqueness and blocks deletion while incidents reference it', async () => {
    const createSvc = await request(app)
      .post('/api/v1/services')
      .set(authHeader())
      .send({
        name: 'Edge API Gateway',
        environment: 'production',
        ownerTeam: 'Platform',
        healthStatus: 'operational',
      });

    expect(createSvc.status).toBe(201);
    expect(createSvc.body.data.slug).toBe('edge-api-gateway');
    const serviceId = createSvc.body.data._id;

    const dupSvc = await request(app)
      .post('/api/v1/services')
      .set(authHeader())
      .send({
        name: 'Edge API Gateway',
        environment: 'production',
        ownerTeam: 'Platform',
      });
    expect(dupSvc.status).toBe(409);

    const incRes = await request(app)
      .post('/api/v1/incidents')
      .set(authHeader())
      .send({
        title: 'Edge gateway elevated 503 responses',
        description: 'Upstream TLS handshake timeouts observed across eu-west-1 ingress pods.',
        severity: 'P1',
        serviceId,
      });
    expect(incRes.status).toBe(201);
    expect(incRes.body.data.incidentKey).toBe('INC-1001');

    const deleteBlocked = await request(app)
      .delete(`/api/v1/services/${serviceId}`)
      .set(authHeader());
    expect(deleteBlocked.status).toBe(409);
    expect(deleteBlocked.body.error.code).toBe('SERVICE_IN_USE');
  });

  it('executes incident lifecycle transitions, root-cause gate, timeline updates, and stats', async () => {
    const svcRes = await request(app)
      .post('/api/v1/services')
      .set(authHeader())
      .send({
        name: 'Orders Database',
        environment: 'production',
        ownerTeam: 'Data',
        healthStatus: 'degraded',
      });
    const serviceId = svcRes.body.data._id;

    const runbookRes = await request(app)
      .post('/api/v1/runbooks')
      .set(authHeader())
      .send({
        title: 'Pool Saturation Recovery',
        category: 'database',
        severityTag: 'P1',
        summary: 'Steps to inspect and clear idle Postgres connections.',
        serviceId,
        steps: [
          { title: 'Inspect pg_stat_activity', commandOrNote: 'SELECT count(*) FROM pg_stat_activity;' },
          { title: 'Recycle stale workers', commandOrNote: 'kubectl rollout restart deploy/orders-worker' },
        ],
      });
    expect(runbookRes.status).toBe(201);
    const runbookId = runbookRes.body.data._id;

    const incRes = await request(app)
      .post('/api/v1/incidents')
      .set(authHeader())
      .send({
        title: 'Orders DB connection starvation',
        description: 'Connection queue depth exceeded threshold during peak checkout window.',
        severity: 'P1',
        serviceId,
        runbookId,
      });
    expect(incRes.status).toBe(201);
    const incidentId = incRes.body.data._id;

    // Resolving without rootCause must fail with 400 ROOT_CAUSE_REQUIRED
    const resolveWithoutRootCause = await request(app)
      .patch(`/api/v1/incidents/${incidentId}/status`)
      .set(authHeader())
      .send({ status: 'resolved' });
    expect(resolveWithoutRootCause.status).toBe(400);
    expect(resolveWithoutRootCause.body.error.code).toBe('ROOT_CAUSE_REQUIRED');

    // Valid progression: open -> investigating -> resolved (with rootCause)
    const investigatingRes = await request(app)
      .patch(`/api/v1/incidents/${incidentId}/status`)
      .set(authHeader())
      .send({ status: 'investigating', note: 'Checking PgBouncer pool stats' });
    expect(investigatingRes.status).toBe(200);
    expect(investigatingRes.body.data.status).toBe('investigating');

    const noteRes = await request(app)
      .post(`/api/v1/incidents/${incidentId}/timeline`)
      .set(authHeader())
      .send({ message: 'Found 42 leaked idle-in-transaction connections.' });
    expect(noteRes.status).toBe(201);
    expect(noteRes.body.data.timeline.length).toBe(3);

    const resolvedRes = await request(app)
      .patch(`/api/v1/incidents/${incidentId}/status`)
      .set(authHeader())
      .send({
        status: 'resolved',
        rootCause: 'Unclosed transaction in batch invoice job exhausted connection pool.',
        resolutionNotes: 'Patched missing finally() block and restarted worker pods.',
      });
    expect(resolvedRes.status).toBe(200);
    expect(resolvedRes.body.data.status).toBe('resolved');
    expect(resolvedRes.body.data.resolvedAt).toBeTruthy();

    // Direct jump from resolved -> open is disallowed
    const invalidJump = await request(app)
      .patch(`/api/v1/incidents/${incidentId}/status`)
      .set(authHeader())
      .send({ status: 'open' });
    expect(invalidJump.status).toBe(400);
    expect(invalidJump.body.error.code).toBe('INVALID_STATUS_TRANSITION');

    // Deleting runbook cleanly unlinks runbookId from incident
    const deleteRb = await request(app)
      .delete(`/api/v1/runbooks/${runbookId}`)
      .set(authHeader());
    expect(deleteRb.status).toBe(200);

    const afterDeleteRb = await request(app)
      .get(`/api/v1/incidents/${incidentId}`)
      .set(authHeader());
    expect(afterDeleteRb.status).toBe(200);
    expect(afterDeleteRb.body.data.runbookId).toBeNull();

    // Stats endpoint reflects resolved count & service health
    const statsRes = await request(app).get('/api/v1/incidents/stats').set(authHeader());
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.totalIncidents).toBe(1);
    expect(statsRes.body.data.byStatus.resolved).toBe(1);
    expect(statsRes.body.data.serviceHealth.degraded).toBe(1);
  });

  it('validates invalid ObjectIds and query parameters cleanly', async () => {
    const badId = await request(app)
      .get('/api/v1/incidents/not-a-valid-id')
      .set(authHeader());
    expect(badId.status).toBe(400);
    expect(badId.body.error.code).toBe('VALIDATION_ERROR');

    const badFilter = await request(app)
      .get('/api/v1/incidents?severity=P99')
      .set(authHeader());
    expect(badFilter.status).toBe(400);
  });

  it('clears resolvedAt when reopening a resolved incident to investigating', async () => {
    const svcRes = await request(app)
      .post('/api/v1/services')
      .set(authHeader())
      .send({ name: 'Queue Worker', environment: 'production', ownerTeam: 'Core' });
    const serviceId = svcRes.body.data._id;

    const incRes = await request(app)
      .post('/api/v1/incidents')
      .set(authHeader())
      .send({
        title: 'Queue consumer stalled on shard 2',
        description: 'Messages backed up above alert threshold for 10 minutes.',
        severity: 'P2',
        serviceId,
      });
    const incidentId = incRes.body.data._id;

    const resolvedRes = await request(app)
      .patch(`/api/v1/incidents/${incidentId}/status`)
      .set(authHeader())
      .send({
        status: 'resolved',
        rootCause: 'Deadlock on shard lock table paused consumer polling.',
      });
    expect(resolvedRes.status).toBe(200);
    expect(resolvedRes.body.data.resolvedAt).toBeTruthy();

    const reopenedRes = await request(app)
      .patch(`/api/v1/incidents/${incidentId}/status`)
      .set(authHeader())
      .send({ status: 'investigating', note: 'Error rate returned after deploy' });
    expect(reopenedRes.status).toBe(200);
    expect(reopenedRes.body.data.status).toBe('investigating');
    expect(reopenedRes.body.data.resolvedAt).toBeNull();
  });

  it('rejects renaming a service to an existing service slug with 409', async () => {
    await request(app)
      .post('/api/v1/services')
      .set(authHeader())
      .send({ name: 'Cache Redis', environment: 'production', ownerTeam: 'Infra' });

    const secondSvc = await request(app)
      .post('/api/v1/services')
      .set(authHeader())
      .send({ name: 'Search Indexer', environment: 'staging', ownerTeam: 'Search' });

    const renameConflict = await request(app)
      .patch(`/api/v1/services/${secondSvc.body.data._id}`)
      .set(authHeader())
      .send({ name: 'Cache Redis' });

    expect(renameConflict.status).toBe(409);
    expect(renameConflict.body.error.code).toBe('DUPLICATE_SERVICE');
  });

  it('preserves omitted optional references during partial PATCH updates', async () => {
    const authMe = await request(app).get('/api/v1/auth/me').set(authHeader());
    const userId = authMe.body.data.user.id;

    const svcRes = await request(app)
      .post('/api/v1/services')
      .set(authHeader())
      .send({ name: 'Notification Relay', environment: 'production', ownerTeam: 'Comms' });
    const serviceId = svcRes.body.data._id;

    const rbRes = await request(app)
      .post('/api/v1/runbooks')
      .set(authHeader())
      .send({
        title: 'SMTP Retry Queue Drain',
        category: 'networking',
        severityTag: 'P2',
        summary: 'Steps to inspect and drain queued SMTP jobs.',
        serviceId,
        steps: [{ title: 'Check SMTP queue', commandOrNote: 'mailq | head' }],
      });
    const runbookId = rbRes.body.data._id;

    const incRes = await request(app)
      .post('/api/v1/incidents')
      .set(authHeader())
      .send({
        title: 'Notification relay delivery delay',
        description: 'Transactional emails delayed by 5 minutes in eu-central-1.',
        severity: 'P2',
        serviceId,
        runbookId,
      });
    const incidentId = incRes.body.data._id;

    // Assign incident without sending runbookId — must keep existing runbookId
    const patchInc = await request(app)
      .patch(`/api/v1/incidents/${incidentId}`)
      .set(authHeader())
      .send({ assigneeId: userId });
    expect(patchInc.status).toBe(200);
    expect(patchInc.body.data.assigneeId._id).toBe(userId);
    expect(patchInc.body.data.runbookId._id).toBe(runbookId);

    // Mark runbook verified without sending serviceId — must keep existing serviceId
    const patchRb = await request(app)
      .patch(`/api/v1/runbooks/${runbookId}`)
      .set(authHeader())
      .send({ markVerified: true });
    expect(patchRb.status).toBe(200);
    expect(patchRb.body.data.serviceId._id).toBe(serviceId);
  });
});
