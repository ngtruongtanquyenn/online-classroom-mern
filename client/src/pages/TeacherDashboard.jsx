import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { Plus, Trash2, FolderOpen, Pencil, Users, FileText, X } from 'lucide-react';

export default function TeacherDashboard() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    isPublished: true,
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [coursesRes, catRes] = await Promise.all([
        axiosClient.get('/courses/my-courses'),
        axiosClient.get('/categories'),
      ]);
      setCourses(coursesRes.data);
      setCategories(catRes.data);
      setForm((prev) => ({
        ...prev,
        category: prev.category || catRes.data[0]?.name || 'Lập trình Web',
      }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      title: '',
      description: '',
      category: categories[0]?.name || 'Lập trình Web',
      isPublished: true,
    });
  };

  const handleStartEdit = (course) => {
    setEditingId(course._id);
    setMessage(null);
    setForm({
      title: course.title,
      description: course.description,
      category: course.category,
      isPublished: course.isPublished !== false,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      if (editingId) {
        await axiosClient.put(`/courses/${editingId}`, form);
        setMessage({ type: 'success', text: 'Đã cập nhật thông tin khóa học.' });
      } else {
        await axiosClient.post('/courses', form);
        setMessage({ type: 'success', text: 'Đã tạo khóa học mới.' });
      }
      resetForm();
      await fetchData();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Có lỗi xảy ra khi lưu khóa học.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Xác nhận xóa khóa học "${title}"?`)) return;
    setMessage(null);
    try {
      await axiosClient.delete(`/courses/${id}`);
      if (editingId === id) resetForm();
      setMessage({ type: 'success', text: 'Đã xóa khóa học.' });
      await fetchData();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Không thể xóa khóa học.',
      });
    }
  };

  const totalStudents = courses.reduce((acc, c) => acc + (c.studentCount || 0), 0);
  const publishedCount = courses.filter((c) => c.isPublished !== false).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Quản lý giảng dạy</h1>
        <p className="text-sm text-slate-600 mt-1">
          Tạo, cập nhật khóa học, đăng tải tài liệu và quản lý bài tập cho sinh viên.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <p className="text-xs font-medium text-slate-500">Tổng số khóa học</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{courses.length}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <p className="text-xs font-medium text-slate-500">Khóa học đang mở</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{publishedCount}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <p className="text-xs font-medium text-slate-500">Tổng lượt sinh viên ghi danh</p>
          <p className="text-2xl font-bold text-[#0056d2] mt-1">{totalStudents}</p>
        </div>
      </div>

      {message && (
        <div
          className={`mb-6 px-4 py-3 rounded-lg text-sm border flex items-center justify-between ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <span>{message.text}</span>
          <button
            onClick={() => setMessage(null)}
            className="text-xs font-medium underline cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Create / Edit Course Form */}
        <div className="bg-white p-6 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              {editingId ? (
                <Pencil className="w-4 h-4 text-[#0056d2]" />
              ) : (
                <Plus className="w-4 h-4 text-[#0056d2]" />
              )}
              <span>{editingId ? 'Chỉnh sửa khóa học' : 'Tạo khóa học mới'}</span>
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Hủy sửa
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Tên khóa học
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0056d2]/20 focus:border-[#0056d2]"
                placeholder="VD: Phát triển ứng dụng Web với MERN"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Danh mục
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0056d2]/20 focus:border-[#0056d2]"
              >
                {categories.map((cat) => (
                  <option key={cat._id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
                {form.category && !categories.some((c) => c.name === form.category) && (
                  <option value={form.category}>{form.category}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Mô tả khóa học
              </label>
              <textarea
                required
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0056d2]/20 focus:border-[#0056d2]"
                placeholder="Tóm tắt nội dung, mục tiêu môn học..."
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="rounded border-slate-300 text-[#0056d2] focus:ring-[#0056d2]"
              />
              <span>Hiển thị khóa học công khai cho sinh viên ghi danh</span>
            </label>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 bg-[#0056d2] hover:bg-[#00419e] disabled:opacity-60 text-white font-medium py-2.5 rounded-lg text-sm transition cursor-pointer"
              >
                {saving
                  ? 'Đang lưu...'
                  : editingId
                  ? 'Lưu thay đổi'
                  : 'Tạo khóa học'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-sm font-medium cursor-pointer"
                >
                  Hủy
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Courses List */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Danh sách lớp học ({courses.length})
          </h2>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-28 bg-white rounded-xl border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : courses.length === 0 ? (
            <div className="bg-white p-10 rounded-xl border border-slate-200 text-center">
              <p className="text-sm text-slate-600">
                Bạn chưa tạo khóa học nào. Sử dụng biểu mẫu bên trái để bắt đầu.
              </p>
            </div>
          ) : (
            courses.map((course) => (
              <div
                key={course._id}
                className={`bg-white p-5 rounded-xl border transition ${
                  editingId === course._id
                    ? 'border-[#0056d2] ring-2 ring-[#0056d2]/10'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded">
                        {course.category}
                      </span>
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded ${
                          course.isPublished !== false
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {course.isPublished !== false ? 'Đang mở' : 'Đang ẩn'}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{course.title}</h3>
                    <p className="text-sm text-slate-600 line-clamp-2">{course.description}</p>
                    <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
                      <span className="inline-flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" />
                        {course.materials?.length || 0} tài liệu
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {course.studentCount || 0} sinh viên
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      to={`/courses/${course._id}`}
                      className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3 py-2 rounded-lg text-xs font-medium transition"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Vào lớp</span>
                    </Link>
                    <button
                      onClick={() => handleStartEdit(course)}
                      className="inline-flex items-center gap-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 px-3 py-2 rounded-lg text-xs font-medium transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Sửa</span>
                    </button>
                    <button
                      onClick={() => handleDelete(course._id, course.title)}
                      className="inline-flex items-center gap-1.5 border border-rose-200 hover:bg-rose-50 text-rose-600 px-3 py-2 rounded-lg text-xs font-medium transition cursor-pointer"
                      title="Xóa khóa học"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
