import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { getRoleLabel } from '../utils/courseStyle';
import {
  Users,
  BookOpen,
  FolderTree,
  GraduationCap,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  ExternalLink,
} from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalCourses: 0,
    totalEnrollments: 0,
    totalCategories: 0,
  });
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeTab, setActiveTab] = useState('users');
  const [notice, setNotice] = useState(null);

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [courseSearch, setCourseSearch] = useState('');
  const [courseCatFilter, setCourseCatFilter] = useState('all');

  // Category Form
  const [catForm, setCatForm] = useState({ name: '', description: '' });
  const [editingCatId, setEditingCatId] = useState(null);

  const fetchData = async () => {
    const [statsRes, usersRes, coursesRes, categoriesRes] = await Promise.all([
      axiosClient.get('/admin/stats'),
      axiosClient.get('/admin/users'),
      axiosClient.get('/admin/courses'),
      axiosClient.get('/categories'),
    ]);
    setStats(statsRes.data);
    setUsers(usersRes.data);
    setCourses(coursesRes.data);
    setCategories(categoriesRes.data);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showNotice = (type, text) => setNotice({ type, text });

  const handleToggleUser = async (userId) => {
    try {
      const { data } = await axiosClient.put(`/admin/users/${userId}/toggle-status`);
      showNotice('success', data.message);
      await fetchData();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Thao tác thất bại');
    }
  };

  const handleUpdateCourseAdmin = async (courseId, payload) => {
    try {
      await axiosClient.put(`/admin/courses/${courseId}`, payload);
      showNotice('success', 'Đã cập nhật khóa học.');
      await fetchData();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Không thể cập nhật khóa học');
    }
  };

  const handleDeleteCourse = async (courseId, title) => {
    if (!window.confirm(`Xác nhận xóa khóa học "${title}"?`)) return;
    try {
      await axiosClient.delete(`/courses/${courseId}`);
      showNotice('success', 'Đã xóa khóa học.');
      await fetchData();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Không thể xóa khóa học');
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCatId) {
        await axiosClient.put(`/categories/${editingCatId}`, catForm);
        showNotice('success', 'Đã cập nhật danh mục.');
      } else {
        await axiosClient.post('/categories', catForm);
        showNotice('success', 'Đã thêm danh mục mới.');
      }
      setEditingCatId(null);
      setCatForm({ name: '', description: '' });
      await fetchData();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Không thể lưu danh mục');
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Xác nhận xóa danh mục "${cat.name}"?`)) return;
    try {
      await axiosClient.delete(`/categories/${cat._id}`);
      if (editingCatId === cat._id) {
        setEditingCatId(null);
        setCatForm({ name: '', description: '' });
      }
      showNotice('success', 'Đã xóa danh mục.');
      await fetchData();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Không thể xóa danh mục');
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    const q = userSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      u.fullName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q);
    return matchRole && matchSearch;
  });

  const filteredCourses = courses.filter((c) => {
    const matchCat = courseCatFilter === 'all' || c.category === courseCatFilter;
    const q = courseSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      c.title?.toLowerCase().includes(q) ||
      c.teacher?.fullName?.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Quản trị hệ thống</h1>
        <p className="text-sm text-slate-600 mt-1">
          Quản lý tài khoản người dùng, khóa học và danh mục khóa học trên toàn hệ thống.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#0056d2] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Người dùng</p>
            <p className="text-2xl font-bold text-slate-900">{stats.totalUsers}</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Khóa học</p>
            <p className="text-2xl font-bold text-slate-900">{stats.totalCourses}</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <FolderTree className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Danh mục</p>
            <p className="text-2xl font-bold text-slate-900">{categories.length}</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Lượt ghi danh</p>
            <p className="text-2xl font-bold text-slate-900">{stats.totalEnrollments}</p>
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`mb-6 px-4 py-3 rounded-lg text-sm border flex items-center justify-between ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <span>{notice.text}</span>
          <button
            onClick={() => setNotice(null)}
            className="text-xs font-medium underline cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200 mb-6 overflow-x-auto">
        {[
          { key: 'users', label: `Người dùng (${users.length})` },
          { key: 'courses', label: `Khóa học (${courses.length})` },
          { key: 'categories', label: `Danh mục khóa học (${categories.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition cursor-pointer ${
              activeTab === tab.key
                ? 'border-[#0056d2] text-[#0056d2]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: USERS */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Tìm theo họ tên hoặc email..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0056d2]"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="all">Tất cả vai trò</option>
              <option value="student">Sinh viên</option>
              <option value="teacher">Giảng viên</option>
              <option value="admin">Quản trị viên</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Họ tên</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Vai trò</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 font-medium text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-medium text-slate-900">{u.fullName}</td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700">
                        {getRoleLabel(u.role)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded text-xs font-medium ${
                          u.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.isActive ? 'Đang hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.role !== 'admin' ? (
                        <button
                          onClick={() => handleToggleUser(u._id)}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition ${
                            u.isActive
                              ? 'border border-rose-200 text-rose-600 hover:bg-rose-50'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                        >
                          {u.isActive ? 'Khóa tài khoản' : 'Mở khóa'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: COURSES */}
      {activeTab === 'courses' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="Tìm tên khóa học hoặc giảng viên..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0056d2]"
              />
            </div>
            <select
              value={courseCatFilter}
              onChange={(e) => setCourseCatFilter(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="all">Tất cả danh mục</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Khóa học</th>
                  <th className="px-4 py-3 font-medium">Danh mục</th>
                  <th className="px-4 py-3 font-medium">Giảng viên</th>
                  <th className="px-4 py-3 font-medium">Sinh viên</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 font-medium text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCourses.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <Link
                        to={`/courses/${c._id}`}
                        className="font-medium text-slate-900 hover:text-[#0056d2] inline-flex items-center gap-1"
                      >
                        <span>{c.title}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={c.category}
                        onChange={(e) =>
                          handleUpdateCourseAdmin(c._id, { category: e.target.value })
                        }
                        className="px-2.5 py-1 border border-slate-300 rounded-md text-xs bg-white"
                      >
                        {categories.map((cat) => (
                          <option key={cat._id} value={cat.name}>
                            {cat.name}
                          </option>
                        ))}
                        {!categories.some((cat) => cat.name === c.category) && (
                          <option value={c.category}>{c.category}</option>
                        )}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{c.teacher?.fullName}</td>
                    <td className="px-4 py-3 text-slate-600">{c.studentCount || 0}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() =>
                          handleUpdateCourseAdmin(c._id, {
                            isPublished: !(c.isPublished !== false),
                          })
                        }
                        className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                          c.isPublished !== false
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                        }`}
                      >
                        {c.isPublished !== false ? 'Đang mở' : 'Đang ẩn'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDeleteCourse(c._id, c.title)}
                        className="px-3 py-1.5 rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-medium cursor-pointer"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Category Form */}
          <div className="bg-white p-6 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                {editingCatId ? (
                  <Pencil className="w-4 h-4 text-[#0056d2]" />
                ) : (
                  <Plus className="w-4 h-4 text-[#0056d2]" />
                )}
                <span>{editingCatId ? 'Cập nhật danh mục' : 'Thêm danh mục mới'}</span>
              </h2>
              {editingCatId && (
                <button
                  onClick={() => {
                    setEditingCatId(null);
                    setCatForm({ name: '', description: '' });
                  }}
                  className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Hủy
                </button>
              )}
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tên danh mục
                </label>
                <input
                  type="text"
                  required
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  placeholder="VD: An toàn thông tin"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0056d2]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Mô tả ngắn
                </label>
                <textarea
                  rows={3}
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  placeholder="Mô tả nội dung thuộc danh mục này..."
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#0056d2]"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#0056d2] hover:bg-[#00419e] text-white font-medium py-2.5 rounded-lg text-sm transition cursor-pointer"
              >
                {editingCatId ? 'Lưu danh mục' : 'Thêm danh mục'}
              </button>
            </form>
          </div>

          {/* Categories Table */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-medium">Tên danh mục</th>
                    <th className="px-4 py-3 font-medium">Mô tả</th>
                    <th className="px-4 py-3 font-medium">Số khóa học</th>
                    <th className="px-4 py-3 font-medium text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categories.map((cat) => (
                    <tr key={cat._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {cat.name}
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-xs max-w-xs">
                        {cat.description || '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-700 font-medium">
                        {cat.courseCount || 0}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => {
                              setEditingCatId(cat._id);
                              setCatForm({
                                name: cat.name,
                                description: cat.description || '',
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Sửa
                          </button>
                          <button
                            onClick={() => handleDeleteCategory(cat)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-medium cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
