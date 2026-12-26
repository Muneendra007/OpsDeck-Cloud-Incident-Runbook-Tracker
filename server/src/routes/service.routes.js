import { Router } from 'express';
import * as serviceController from '../controllers/service.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  createServiceSchema,
  listServicesQuerySchema,
  serviceIdParamSchema,
  updateServiceSchema,
} from '../validators/service.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listServicesQuerySchema), serviceController.listServices);
router.get('/:id', validate(serviceIdParamSchema), serviceController.getService);
router.post('/', validate(createServiceSchema), serviceController.createService);
router.patch('/:id', validate(updateServiceSchema), serviceController.updateService);
router.delete('/:id', validate(serviceIdParamSchema), serviceController.deleteService);

export default router;
