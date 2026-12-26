import { Router } from 'express';
import { authenticateUser } from '../middlewares/auth.middleware';
import { checkRole } from '../middlewares/role.middleware';
import { getSystemLogs, getAdminStats } from '../controllers/log.controller';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticateUser);
router.use(checkRole([Role.ADMIN]));

router.get('/', getSystemLogs);
router.get('/stats', getAdminStats);

export default router;
