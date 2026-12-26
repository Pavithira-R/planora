import express from 'express';
import { authenticateUser } from '../middlewares/auth.middleware';
import { checkRole } from '../middlewares/role.middleware';
import { 
  deactivateUser, 
  activateUser,
  deleteUser,
  updateUserRole, 
  getUsersList, 
  getUserById, 
  createUserByAdmin 
} from '../controllers/user.controller';
import { Role } from '@prisma/client';

const router = express.Router();

// Apply auth + role checking globally to all admin user routes
router.use(authenticateUser);
router.use(checkRole([Role.ADMIN]));

// Route: GET /api/admin/users
router.get('/', getUsersList);

// Route: POST /api/admin/users
router.post('/', createUserByAdmin);

// Route: GET /api/admin/users/:id
router.get('/:id', getUserById);

// Route: PATCH /api/admin/users/:id/deactivate
router.patch('/:id/deactivate', deactivateUser);

// Route: PATCH /api/admin/users/:id/activate
router.patch('/:id/activate', activateUser);

// Route: DELETE /api/admin/users/:id
router.delete('/:id', deleteUser);

// Route: PATCH /api/admin/users/:id/role
router.patch('/:id/role', updateUserRole);

export default router;