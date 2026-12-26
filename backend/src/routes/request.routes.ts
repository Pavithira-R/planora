import { Router } from 'express';
import { authenticateUser } from '../middlewares/auth.middleware';
import { checkRole } from '../middlewares/role.middleware';
import {
  getRegistrationRequests,
  approveRegistrationRequest,
  rejectRegistrationRequest
} from '../controllers/request.controller';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticateUser);
router.use(checkRole([Role.ADMIN]));

router.get('/', getRegistrationRequests);
router.post('/:id/approve', approveRegistrationRequest);
router.post('/:id/reject', rejectRegistrationRequest);

export default router;
