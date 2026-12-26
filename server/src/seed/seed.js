import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { Counter } from '../models/Counter.js';
import { Incident } from '../models/Incident.js';
import { Runbook } from '../models/Runbook.js';
import { Service } from '../models/Service.js';
import { User } from '../models/User.js';

async function seed() {
  await connectDatabase(env.mongoUri);

  await Promise.all([
    Incident.deleteMany({}),
    Runbook.deleteMany({}),
    Service.deleteMany({}),
    User.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  const demoPasswordHash = await bcrypt.hash('DemoPass123!', 10);

  const [alex, priya] = await User.create([
    {
      name: 'Alex Rivera',
      email: 'alex@opsdeck.dev',
      passwordHash: demoPasswordHash,
      role: 'admin',
    },
    {
      name: 'Priya Nair',
      email: 'priya@opsdeck.dev',
      passwordHash: demoPasswordHash,
      role: 'responder',
    },
  ]);

  const services = await Service.create([
    {
      name: 'Auth Gateway',
      slug: 'auth-gateway',
      environment: 'production',
      ownerTeam: 'Platform Security',
      healthStatus: 'degraded',
      description: 'JWT issuance, OAuth callbacks, and edge session validation.',
      createdBy: alex._id,
    },
    {
      name: 'Billing Worker',
      slug: 'billing-worker',
      environment: 'production',
      ownerTeam: 'Revenue Infra',
      healthStatus: 'operational',
      description: 'Asynchronous invoice aggregation and Stripe webhook consumer.',
      createdBy: alex._id,
    },
    {
      name: 'Primary Postgres Cluster',
      slug: 'primary-postgres-cluster',
      environment: 'production',
      ownerTeam: 'Data Reliability',
      healthStatus: 'outage',
      description: 'Multi-AZ primary relational store for core tenant metadata.',
      createdBy: priya._id,
    },
    {
      name: 'Staging Preview Runner',
      slug: 'staging-preview-runner',
      environment: 'staging',
      ownerTeam: 'Developer Experience',
      healthStatus: 'operational',
      description: 'Ephemeral PR preview environment orchestrator.',
      createdBy: priya._id,
    },
  ]);

  const [authSvc, billingSvc, pgSvc, stagingSvc] = services;

  const runbooks = await Runbook.create([
    {
      title: 'Postgres Connection Pool Exhaustion',
      category: 'database',
      severityTag: 'P1',
      summary: 'Diagnose and relieve PgBouncer saturation when active connections exceed 90%.',
      serviceId: pgSvc._id,
      lastVerifiedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      createdBy: alex._id,
      steps: [
        {
          order: 1,
          title: 'Inspect active and idle-in-transaction sessions',
          commandOrNote:
            "SELECT state, count(*) FROM pg_stat_activity GROUP BY state ORDER BY count DESC;",
        },
        {
          order: 2,
          title: 'Verify PgBouncer pool utilization',
          commandOrNote: 'psql -p 6432 -U pgbouncer -d pgbouncer -c "SHOW POOLS;"',
        },
        {
          order: 3,
          title: 'Terminate long-running idle transactions (>5 min)',
          commandOrNote:
            "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle in transaction' AND now() - state_change > interval '5 minutes';",
        },
      ],
    },
    {
      title: 'Auth Gateway Latency Spike & JWKS Cache Refresh',
      category: 'auth',
      severityTag: 'P2',
      summary: 'Mitigate elevated 504s caused by stale signing key caches or upstream timeout.',
      serviceId: authSvc._id,
      lastVerifiedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      createdBy: priya._id,
      steps: [
        {
          order: 1,
          title: 'Check p95 upstream token verification latency',
          commandOrNote: 'kubectl logs -n auth deploy/auth-gateway --tail=200 | grep "latency_ms"',
        },
        {
          order: 2,
          title: 'Trigger safe rolling restart of gateway pods',
          commandOrNote: 'kubectl rollout restart deployment/auth-gateway -n auth',
        },
      ],
    },
    {
      title: 'Webhook Dead-Letter Queue Replay',
      category: 'deployment',
      severityTag: 'P3',
      summary: 'Safely drain and replay failed billing webhook events after downstream recovery.',
      serviceId: billingSvc._id,
      lastVerifiedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      createdBy: alex._id,
      steps: [
        {
          order: 1,
          title: 'Check DLQ depth before replay',
          commandOrNote: 'node scripts/inspect-dlq.js --queue=billing-webhooks',
        },
        {
          order: 2,
          title: 'Replay in batches of 50 with rate limit guard',
          commandOrNote: 'node scripts/replay-dlq.js --batch=50 --delay-ms=250',
        },
      ],
    },
  ]);

  const [pgRunbook, authRunbook, billingRunbook] = runbooks;

  const now = Date.now();
  const minutesAgo = (mins) => new Date(now - mins * 60 * 1000);

  await Counter.create({ _id: 'incident', seq: 1004 });

  await Incident.create([
    {
      incidentKey: 'INC-1001',
      title: 'Primary Postgres connection pool saturated in us-east-1',
      description:
        'API pods are reporting ECONNRESET and timeout errors acquiring connections from PgBouncer after traffic surge.',
      severity: 'P1',
      status: 'investigating',
      serviceId: pgSvc._id,
      runbookId: pgRunbook._id,
      assigneeId: alex._id,
      reportedBy: priya._id,
      createdAt: minutesAgo(95),
      updatedAt: minutesAgo(20),
      timeline: [
        {
          action: 'CREATED',
          message: 'Incident INC-1001 opened with severity P1',
          authorName: priya.name,
          authorId: priya._id,
          createdAt: minutesAgo(95),
        },
        {
          action: 'STATUS_CHANGED',
          message: 'Status changed from open to investigating — Running PgBouncer diagnostics',
          authorName: alex.name,
          authorId: alex._id,
          createdAt: minutesAgo(75),
        },
      ],
    },
    {
      incidentKey: 'INC-1002',
      title: 'Auth Gateway intermittent 502 errors on token refresh',
      description:
        'Roughly 4% of /oauth/token requests are timing out at the edge proxy during peak login traffic.',
      severity: 'P2',
      status: 'open',
      serviceId: authSvc._id,
      runbookId: authRunbook._id,
      assigneeId: priya._id,
      reportedBy: alex._id,
      createdAt: minutesAgo(45),
      updatedAt: minutesAgo(45),
      timeline: [
        {
          action: 'CREATED',
          message: 'Incident INC-1002 opened with severity P2',
          authorName: alex.name,
          authorId: alex._id,
          createdAt: minutesAgo(45),
        },
      ],
    },
    {
      incidentKey: 'INC-1003',
      title: 'Billing webhook worker backlog after TLS certificate rotation',
      description:
        'Outbound webhook deliveries backed up for 18 minutes while worker trust store picked up rotated CA.',
      severity: 'P3',
      status: 'mitigated',
      serviceId: billingSvc._id,
      runbookId: billingRunbook._id,
      assigneeId: alex._id,
      reportedBy: alex._id,
      rootCause: 'Worker container lacked refreshed CA bundle mount until rollout completed.',
      createdAt: minutesAgo(180),
      updatedAt: minutesAgo(35),
      timeline: [
        {
          action: 'CREATED',
          message: 'Incident INC-1003 opened with severity P3',
          authorName: alex.name,
          authorId: alex._id,
          createdAt: minutesAgo(180),
        },
        {
          action: 'STATUS_CHANGED',
          message: 'Status changed from open to mitigated — Replaying DLQ batches',
          authorName: alex.name,
          authorId: alex._id,
          createdAt: minutesAgo(35),
        },
      ],
    },
    {
      incidentKey: 'INC-1004',
      title: 'Staging preview runner failed to clean up stale namespaces',
      description:
        'Ephemeral PR namespaces older than 48h accumulated and exhausted staging cluster quota.',
      severity: 'P4',
      status: 'resolved',
      serviceId: stagingSvc._id,
      runbookId: null,
      assigneeId: priya._id,
      reportedBy: priya._id,
      rootCause: 'Cron cleanup job RBAC role was missing namespace delete permission after upgrade.',
      resolutionNotes: 'Updated ClusterRole binding and purged 24 stale preview namespaces.',
      createdAt: minutesAgo(320),
      resolvedAt: minutesAgo(265),
      updatedAt: minutesAgo(265),
      timeline: [
        {
          action: 'CREATED',
          message: 'Incident INC-1004 opened with severity P4',
          authorName: priya.name,
          authorId: priya._id,
          createdAt: minutesAgo(320),
        },
        {
          action: 'STATUS_CHANGED',
          message: 'Status changed from open to resolved — RBAC patch applied',
          authorName: priya.name,
          authorId: priya._id,
          createdAt: minutesAgo(265),
        },
      ],
    },
  ]);

  console.log('[Seed] Seeded 2 users, 4 services, 3 runbooks, and 4 incidents.');
  console.log('[Seed] Demo login -> alex@opsdeck.dev / DemoPass123!');
  await disconnectDatabase();
}

seed().catch(async (error) => {
  console.error('[Seed] Failed:', error);
  await disconnectDatabase();
  process.exit(1);
});
