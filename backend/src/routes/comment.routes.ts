import { Router } from 'express';
import { CommentController } from '../controllers/comment.controller';
import { authenticateUser } from '../middlewares/auth.middleware';
import { checkRole } from '../middlewares/role.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticateUser);
router.use(checkRole([Role.PROJECT_MANAGER, Role.COLLABORATOR]));

router.put('/:id', CommentController.updateComment);
router.patch('/:id', CommentController.updateComment);
router.delete('/:id', CommentController.deleteComment);

export default router;
