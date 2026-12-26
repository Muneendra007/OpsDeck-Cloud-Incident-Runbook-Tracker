import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './auth.routes.js';
import incidentRoutes from './incident.routes.js';
import runbookRoutes from './runbook.routes.js';
import serviceRoutes from './service.routes.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/health', (_req, res) => {
  const readyState = mongoose.connection.readyState;
  const dbStatus = readyState === 1 ? 'connected' : 'disconnected';

  return sendSuccess(res, {
    message: 'OpsDeck API is running',
    data: {
      status: 'ok',
      database: dbStatus,
      timestamp: new Date().toISOString(),
    },
  });
});

router.use('/auth', authRoutes);
router.use('/services', serviceRoutes);
router.use('/runbooks', runbookRoutes);
router.use('/incidents', incidentRoutes);

export default router;
