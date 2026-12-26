import { Router } from 'express';
import { SubtaskController } from '../controllers/subtask.controller';
import { authenticateUser } from '../middlewares/auth.middleware';
import { checkRole } from '../middlewares/role.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticateUser);
router.use(checkRole([Role.PROJECT_MANAGER, Role.COLLABORATOR]));

router.patch('/:id', SubtaskController.updateSubtask);
router.delete('/:id', SubtaskController.deleteSubtask);

export default router;
