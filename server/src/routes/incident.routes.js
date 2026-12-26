import { Router } from 'express';
import * as incidentController from '../controllers/incident.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  addTimelineNoteSchema,
  createIncidentSchema,
  incidentIdParamSchema,
  listIncidentsQuerySchema,
  transitionIncidentStatusSchema,
  updateIncidentSchema,
} from '../validators/incident.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/stats', incidentController.getStats);
router.get('/', validate(listIncidentsQuerySchema), incidentController.listIncidents);
router.get('/:id', validate(incidentIdParamSchema), incidentController.getIncident);
router.post('/', validate(createIncidentSchema), incidentController.createIncident);
router.patch('/:id', validate(updateIncidentSchema), incidentController.updateIncident);
router.patch(
  '/:id/status',
  validate(transitionIncidentStatusSchema),
  incidentController.transitionStatus
);
router.post(
  '/:id/timeline',
  validate(addTimelineNoteSchema),
  incidentController.addTimelineNote
);
router.delete('/:id', validate(incidentIdParamSchema), incidentController.deleteIncident);

export default router;
