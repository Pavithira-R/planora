import { Router } from 'express';
import { LabelController } from '../controllers/label.controller';
import { authenticateUser } from '../middlewares/auth.middleware';
import { checkRole } from '../middlewares/role.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticateUser);
router.use(checkRole([Role.PROJECT_MANAGER]));

router.patch('/:id', LabelController.updateLabel);
router.delete('/:id', LabelController.deleteLabel);

export default router;
