import User from '../models/User.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Category from '../models/Category.js';

// @desc    Thống kê tổng quan cho Dashboard Admin
// @route   GET /api/admin/stats
export const getSystemStats = async (req, res, next) => {
  try {
    const [totalUsers, totalCourses, totalEnrollments, totalCategories] =
      await Promise.all([
        User.countDocuments(),
        Course.countDocuments(),
        Enrollment.countDocuments(),
        Category.countDocuments(),
      ]);

    res.json({ totalUsers, totalCourses, totalEnrollments, totalCategories });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy danh sách tất cả người dùng
// @route   GET /api/admin/users
export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort('-createdAt');
    res.json(users);
  } catch (error) {
    next(error);
  }
};

// @desc    Khóa hoặc Mở khóa tài khoản người dùng
// @route   PUT /api/admin/users/:id/toggle-status
export const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('Không tìm thấy người dùng');
    }

    if (user.role === 'admin') {
      res.status(400);
      throw new Error('Không thể khóa tài khoản Quản trị viên');
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      message: user.isActive ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản',
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Quản lý toàn bộ khóa học trên hệ thống
// @route   GET /api/admin/courses
export const getAllCoursesAdmin = async (req, res, next) => {
  try {
    const [courses, enrollCounts] = await Promise.all([
      Course.find()
        .populate('teacher', 'fullName email')
        .sort('-createdAt')
        .lean(),
      Enrollment.aggregate([{ $group: { _id: '$course', count: { $sum: 1 } } }]),
    ]);

    const countMap = new Map(enrollCounts.map((e) => [e._id.toString(), e.count]));
    const result = courses.map((c) => ({
      ...c,
      studentCount: countMap.get(c._id.toString()) || 0,
    }));

    res.json(result);
  } catch (error) {
    next(error);
  }
};

// @desc    Admin cập nhật danh mục hoặc trạng thái hiển thị của khóa học
// @route   PUT /api/admin/courses/:id
export const updateCourseAdmin = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      res.status(404);
      throw new Error('Không tìm thấy khóa học');
    }

    const { category, isPublished } = req.body;
    if (category !== undefined) course.category = category;
    if (typeof isPublished === 'boolean') course.isPublished = isPublished;

    await course.save();
    res.json(course);
  } catch (error) {
    next(error);
  }
};
