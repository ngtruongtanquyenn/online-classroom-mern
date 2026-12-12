import Category from '../models/Category.js';
import Course from '../models/Course.js';

const DEFAULT_CATEGORIES = [
  { name: 'Lập trình Web', description: 'HTML, CSS, JavaScript, React, Node.js và phát triển ứng dụng web.' },
  { name: 'Cơ sở dữ liệu', description: 'SQL, NoSQL, MongoDB, thiết kế và tối ưu hệ quản trị cơ sở dữ liệu.' },
  { name: 'Trí tuệ nhân tạo', description: 'Machine Learning, Deep Learning và xử lý dữ liệu thông minh.' },
  { name: 'Kỹ thuật phần mềm', description: 'Phân tích thiết kế hệ thống, kiểm thử và quy trình phát triển phần mềm.' },
  { name: 'Mạng máy tính', description: 'Giao thức mạng, quản trị hệ thống và an toàn thông tin cơ bản.' },
];

const ensureDefaultCategories = async () => {
  const count = await Category.countDocuments();
  if (count === 0) {
    const existingCourseCategories = await Course.distinct('category');
    const namesSet = new Set(DEFAULT_CATEGORIES.map((c) => c.name));
    const toInsert = [...DEFAULT_CATEGORIES];

    for (const catName of existingCourseCategories) {
      if (catName && !namesSet.has(catName)) {
        namesSet.add(catName);
        toInsert.push({ name: catName, description: '' });
      }
    }

    await Category.insertMany(toInsert, { ordered: false }).catch(() => {});
  }
};

// @desc    Lấy danh sách tất cả danh mục (kèm số lượng khóa học)
// @route   GET /api/categories
export const getCategories = async (req, res, next) => {
  try {
    await ensureDefaultCategories();

    const [categories, courseCounts] = await Promise.all([
      Category.find().sort('name').lean(),
      Course.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    ]);

    const countMap = new Map(courseCounts.map((item) => [item._id, item.count]));
    const result = categories.map((cat) => ({
      ...cat,
      courseCount: countMap.get(cat.name) || 0,
    }));

    res.json(result);
  } catch (error) {
    next(error);
  }
};

// @desc    Tạo danh mục mới (Admin)
// @route   POST /api/categories
export const createCategory = async (req, res, next) => {
  try {
    const name = req.body.name?.trim();
    const description = req.body.description?.trim() || '';

    if (!name) {
      res.status(400);
      throw new Error('Vui lòng nhập tên danh mục');
    }

    const exists = await Category.findOne({
      name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    });
    if (exists) {
      res.status(400);
      throw new Error('Danh mục này đã tồn tại');
    }

    const category = await Category.create({ name, description });
    res.status(201).json(category);
  } catch (error) {
    next(error);
  }
};

// @desc    Cập nhật danh mục (Admin)
// @route   PUT /api/categories/:id
export const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      throw new Error('Không tìm thấy danh mục');
    }

    const newName = req.body.name?.trim();
    const newDescription =
      req.body.description !== undefined ? req.body.description.trim() : category.description;

    if (!newName) {
      res.status(400);
      throw new Error('Tên danh mục không được để trống');
    }

    const duplicate = await Category.findOne({
      _id: { $ne: category._id },
      name: { $regex: `^${newName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    });
    if (duplicate) {
      res.status(400);
      throw new Error('Tên danh mục này đã tồn tại');
    }

    const oldName = category.name;
    category.name = newName;
    category.description = newDescription;
    await category.save();

    // Đồng bộ tên danh mục sang các khóa học đang sử dụng danh mục cũ
    if (oldName !== newName) {
      await Course.updateMany({ category: oldName }, { category: newName });
    }

    res.json(category);
  } catch (error) {
    next(error);
  }
};

// @desc    Xóa danh mục (Admin)
// @route   DELETE /api/categories/:id
export const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      throw new Error('Không tìm thấy danh mục');
    }

    const usedCount = await Course.countDocuments({ category: category.name });
    if (usedCount > 0) {
      res.status(400);
      throw new Error(
        `Không thể xóa danh mục đang có ${usedCount} khóa học. Hãy chuyển khóa học sang danh mục khác trước.`
      );
    }

    await category.deleteOne();
    res.json({ message: 'Đã xóa danh mục thành công' });
  } catch (error) {
    next(error);
  }
};
