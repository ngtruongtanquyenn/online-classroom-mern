import express from 'express';
import {
  getSystemStats,
  getAllUsers,
  toggleUserStatus,
  getAllCoursesAdmin,
  updateCourseAdmin,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/stats', getSystemStats);
router.get('/users', getAllUsers);
router.put('/users/:id/toggle-status', toggleUserStatus);
router.get('/courses', getAllCoursesAdmin);
router.put('/courses/:id', updateCourseAdmin);

export default router;
