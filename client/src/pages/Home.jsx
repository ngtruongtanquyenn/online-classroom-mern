import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { getCourseCoverStyle } from '../utils/courseStyle';
import { Search, BookOpen, Users, FileText, ArrowRight, Check } from 'lucide-react';

export default function Home() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [enrolledIds, setEnrolledIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState(null);
  const [notice, setNotice] = useState(null);

  const { user } = useAuth();
  const navigate = useNavigate();

  const fetchCourses = async (searchKey = keyword, cat = selectedCategory) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchKey.trim()) params.append('keyword', searchKey.trim());
      if (cat && cat !== 'All') params.append('category', cat);
      const { data } = await axiosClient.get(`/courses?${params.toString()}`);
      setCourses(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    axiosClient.get('/categories').then(({ data }) => setCategories(data)).catch(() => {});
    fetchCourses('', 'All');
  }, []);

  useEffect(() => {
    if (user?.role === 'student') {
      axiosClient
        .get('/enrollments/my-enrollments')
        .then(({ data }) => setEnrolledIds(data.map((e) => e.course?._id)))
        .catch(() => {});
    } else {
      setEnrolledIds([]);
    }
  }, [user]);

  const handleCategoryChange = (catName) => {
    setSelectedCategory(catName);
    fetchCourses(keyword, catName);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCourses(keyword, selectedCategory);
  };

  const handleEnroll = async (courseId) => {
    if (!user) return navigate('/login');
    setEnrollingId(courseId);
    setNotice(null);
    try {
      await axiosClient.post(`/enrollments/${courseId}`);
      setEnrolledIds((prev) => [...prev, courseId]);
      setCourses((prev) =>
        prev.map((c) =>
          c._id === courseId ? { ...c, studentCount: (c.studentCount || 0) + 1 } : c
        )
      );
      setNotice({ type: 'success', text: 'Ghi danh khóa học thành công.' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.response?.data?.message || 'Không thể ghi danh khóa học.',
      });
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <div>
      {/* Catalog Header */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Danh mục khóa học
              </h1>
              <p className="text-slate-600 text-sm sm:text-base mt-2">
                Tìm kiếm lớp học đang mở, xem nội dung bài giảng, tải tài liệu và nộp bài tập trực tuyến.
              </p>
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className="w-full lg:w-[440px] flex items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Tìm theo tên khóa học..."
                  className="w-full pl-10 pr-3.5 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0056d2]/20 focus:border-[#0056d2]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 bg-[#0056d2] hover:bg-[#00419e] text-white text-sm font-medium rounded-lg transition cursor-pointer shrink-0"
              >
                Tìm kiếm
              </button>
            </form>
          </div>

          {/* Category Filter Tabs */}
          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => handleCategoryChange('All')}
              className={`px-3.5 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-[#0056d2] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Tất cả
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                onClick={() => handleCategoryChange(cat.name)}
                className={`px-3.5 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === cat.name
                    ? 'bg-[#0056d2] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Course Grid Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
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

        <div className="flex items-center justify-between mb-5">
          <p className="text-sm text-slate-600">
            {selectedCategory === 'All' ? 'Tất cả danh mục' : selectedCategory} ·{' '}
            <strong className="text-slate-900">{courses.length}</strong> khóa học
          </p>
          {(keyword || selectedCategory !== 'All') && (
            <button
              onClick={() => {
                setKeyword('');
                setSelectedCategory('All');
                fetchCourses('', 'All');
              }}
              className="text-xs font-medium text-[#0056d2] hover:underline cursor-pointer"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden animate-pulse"
              >
                <div className="h-32 bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-5 bg-slate-200 rounded w-3/4" />
                  <div className="h-4 bg-slate-100 rounded w-full" />
                  <div className="h-4 bg-slate-100 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center max-w-lg mx-auto">
            <BookOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h2 className="text-base font-semibold text-slate-900">Không tìm thấy khóa học</h2>
            <p className="text-sm text-slate-500 mt-1">
              Chưa có lớp học nào khớp với tiêu chí tìm kiếm hiện tại.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => {
              const isEnrolled = enrolledIds.includes(course._id);
              const isOwner = user?._id === course.teacher?._id;
              const canEnter = isEnrolled || isOwner || user?.role === 'admin';
              const cover = getCourseCoverStyle(course.category);

              return (
                <article
                  key={course._id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between hover:border-slate-300 hover:shadow-md transition"
                >
                  <div>
                    {/* Course Cover */}
                    <div
                      className={`${cover.bg} relative h-32 p-5 flex flex-col justify-between overflow-hidden`}
                    >
                      <div
                        className={`w-36 h-36 rounded-full ${cover.accent} absolute -right-10 -top-10`}
                      />
                      <span
                        className={`relative self-start text-xs font-medium px-2.5 py-1 rounded ${cover.badge}`}
                      >
                        {course.category}
                      </span>
                      <div className="relative flex items-center gap-4 text-xs text-slate-200">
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

                    {/* Course Body */}
                    <div className="p-5">
                      <h2 className="text-base font-semibold text-slate-900 line-clamp-2 leading-snug">
                        {course.title}
                      </h2>
                      <p className="text-sm text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                        {course.description}
                      </p>
                    </div>
                  </div>

                  {/* Course Footer */}
                  <div className="px-5 pb-5">
                    <div className="flex items-center gap-2.5 py-3 border-t border-slate-100 mb-3">
                      <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center font-semibold text-xs shrink-0">
                        {course.teacher?.fullName?.charAt(0).toUpperCase() || 'G'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500">Giảng viên</p>
                        <p className="text-sm font-medium text-slate-800 truncate">
                          {course.teacher?.fullName || 'Chưa cập nhật'}
                        </p>
                      </div>
                    </div>

                    {canEnter ? (
                      <button
                        onClick={() => navigate(`/courses/${course._id}`)}
                        className="w-full inline-flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white py-2.5 px-4 rounded-lg text-sm font-medium transition cursor-pointer"
                      >
                        {isEnrolled && <Check className="w-4 h-4 text-emerald-400" />}
                        <span>{isOwner ? 'Quản lý lớp học' : 'Vào lớp học'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : user?.role === 'teacher' ? (
                      <button
                        onClick={() => navigate(`/courses/${course._id}`)}
                        className="w-full inline-flex items-center justify-center gap-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 py-2.5 px-4 rounded-lg text-sm font-medium transition cursor-pointer"
                      >
                        <span>Xem thông tin khóa học</span>
                      </button>
                    ) : (
                      <button
                        disabled={enrollingId === course._id}
                        onClick={() => handleEnroll(course._id)}
                        className="w-full bg-[#0056d2] hover:bg-[#00419e] disabled:opacity-60 text-white py-2.5 px-4 rounded-lg text-sm font-medium transition cursor-pointer"
                      >
                        {enrollingId === course._id ? 'Đang ghi danh...' : 'Ghi danh khóa học'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
