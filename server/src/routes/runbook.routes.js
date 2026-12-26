import { Router } from 'express';
import * as runbookController from '../controllers/runbook.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  createRunbookSchema,
  listRunbooksQuerySchema,
  runbookIdParamSchema,
  updateRunbookSchema,
} from '../validators/runbook.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listRunbooksQuerySchema), runbookController.listRunbooks);
router.get('/:id', validate(runbookIdParamSchema), runbookController.getRunbook);
router.post('/', validate(createRunbookSchema), runbookController.createRunbook);
router.patch('/:id', validate(updateRunbookSchema), runbookController.updateRunbook);
router.delete('/:id', validate(runbookIdParamSchema), runbookController.deleteRunbook);

export default router;
