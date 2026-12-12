import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { getCourseCoverStyle } from '../utils/courseStyle';
import { BookOpen, CheckCircle2, Clock, ArrowRight } from 'lucide-react';

export default function StudentDashboard() {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axiosClient
      .get('/enrollments/my-enrollments')
      .then(({ data }) => setEnrollments(data))
      .finally(() => setLoading(false));
  }, []);

  const completedCourses = enrollments.filter((e) => e.progress >= 100).length;
  const avgProgress =
    enrollments.length > 0
      ? Math.round(
          enrollments.reduce((acc, cur) => acc + (cur.progress || 0), 0) / enrollments.length
        )
      : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Khóa học của tôi</h1>
          <p className="text-sm text-slate-600 mt-1">
            Theo dõi tiến độ học tập và tiếp tục các lớp học bạn đã ghi danh.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0056d2] hover:bg-[#00419e] text-white text-sm font-medium transition"
        >
          <span>Tìm thêm khóa học</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#0056d2] flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Khóa học đã ghi danh</p>
            <p className="text-2xl font-bold text-slate-900">{enrollments.length}</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Đã hoàn thành</p>
            <p className="text-2xl font-bold text-slate-900">{completedCourses}</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Tiến độ trung bình</p>
            <p className="text-2xl font-bold text-slate-900">{avgProgress}%</p>
          </div>
        </div>
      </div>

      {/* Course List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 bg-white rounded-xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : enrollments.length === 0 ? (
        <div className="bg-white p-12 rounded-xl text-center border border-slate-200 max-w-lg mx-auto">
          <BookOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900">Chưa có khóa học nào</h2>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            Bạn chưa ghi danh vào lớp học nào. Hãy xem danh mục khóa học đang mở.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 bg-[#0056d2] hover:bg-[#00419e] text-white px-4 py-2 rounded-lg text-sm font-medium transition"
          >
            Xem danh mục khóa học
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {enrollments.map((item) => {
            const totalMaterials = item.course?.materials?.length || 0;
            const completedCount = item.completedMaterials?.length || 0;
            const cover = getCourseCoverStyle(item.course?.category);

            return (
              <div
                key={item._id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between hover:border-slate-300 hover:shadow-sm transition"
              >
                <div>
                  <div className={`${cover.bg} h-24 px-5 py-4 flex flex-col justify-between`}>
                    <span className={`self-start text-xs font-medium px-2.5 py-0.5 rounded ${cover.badge}`}>
                      {item.course?.category}
                    </span>
                    <span className="text-xs text-slate-200">
                      Giảng viên: {item.course?.teacher?.fullName}
                    </span>
                  </div>

                  <div className="p-5">
                    <h3 className="text-base font-semibold text-slate-900 line-clamp-2">
                      {item.course?.title}
                    </h3>

                    <div className="mt-4">
                      <div className="flex justify-between text-xs text-slate-600 mb-1.5">
                        <span>
                          {completedCount}/{totalMaterials} tài liệu
                        </span>
                        <span className="font-semibold text-slate-900">{item.progress}%</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-2 rounded-full transition-all ${
                            item.progress >= 100 ? 'bg-emerald-600' : 'bg-[#0056d2]'
                          }`}
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  <Link
                    to={`/courses/${item.course?._id}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white py-2.5 rounded-lg text-sm font-medium transition"
                  >
                    <span>{item.progress >= 100 ? 'Xem lại khóa học' : 'Tiếp tục học'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
