import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import {
  SERVER_URL,
  getCourseCoverStyle,
  getYouTubeEmbedUrl,
} from '../utils/courseStyle';
import {
  FileText,
  Video,
  BookOpen,
  CheckCircle2,
  Circle,
  Users,
  Trash2,
  Download,
  ExternalLink,
  Calendar,
  Pencil,
  Plus,
  ChevronDown,
  ChevronUp,
  ChevronRight,
} from 'lucide-react';

export default function CourseDetail() {
  const { id } = useParams();
  const { user } = useAuth();

  const [course, setCourse] = useState(null);
  const [categories, setCategories] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [enrollment, setEnrollment] = useState(null);
  const [activeTab, setActiveTab] = useState('materials');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  // Expanded material view (for reading & embedded videos)
  const [expandedMaterialId, setExpandedMaterialId] = useState(null);

  // Edit course inline (Teacher owner)
  const [editingCourse, setEditingCourse] = useState(false);
  const [courseForm, setCourseForm] = useState({
    title: '',
    description: '',
    category: '',
    isPublished: true,
  });

  // Add material (Teacher)
  const [matForm, setMatForm] = useState({
    title: '',
    type: 'pdf',
    videoUrl: '',
    content: '',
  });
  const [matFile, setMatFile] = useState(null);

  // Add assignment (Teacher)
  const [assignForm, setAssignForm] = useState({
    title: '',
    description: '',
    dueDate: '',
  });

  // Student submit state
  const [submitText, setSubmitText] = useState({});
  const [submitFile, setSubmitFile] = useState({});
  const [submittingAssignId, setSubmittingAssignId] = useState(null);

  // Teacher inline grading state: { [submissionId]: { grade, feedback } }
  const [gradeInputs, setGradeInputs] = useState({});
  const [gradingSubId, setGradingSubId] = useState(null);

  const isTeacherOwner =
    user?.role === 'teacher' && course?.teacher?._id === user?._id;
  const canManage = isTeacherOwner || user?.role === 'admin';

  const loadData = async () => {
    setError('');
    try {
      const [courseRes, assignRes] = await Promise.all([
        axiosClient.get(`/courses/${id}`),
        axiosClient.get(`/assignments/course/${id}`),
      ]);

      const loadedCourse = courseRes.data;
      setCourse(loadedCourse);
      setAssignments(assignRes.data);
      setCourseForm({
        title: loadedCourse.title,
        description: loadedCourse.description,
        category: loadedCourse.category,
        isPublished: loadedCourse.isPublished !== false,
      });

      const ownerCheck =
        user?.role === 'teacher' && loadedCourse.teacher?._id === user?._id;

      if (ownerCheck || user?.role === 'admin') {
        const [stuRes, catRes] = await Promise.all([
          axiosClient.get(`/enrollments/course/${id}/students`),
          axiosClient.get('/categories'),
        ]);
        setStudents(stuRes.data);
        setCategories(catRes.data);
      }

      if (user?.role === 'student') {
        const enRes = await axiosClient.get(`/enrollments/course/${id}/me`);
        setEnrollment(enRes.data);
      }

      // Khởi tạo giá trị điểm hiện có cho form chấm điểm của giảng viên
      const initialGrades = {};
      assignRes.data.forEach((a) => {
        (a.submissions || []).forEach((s) => {
          initialGrades[s._id] = {
            grade: s.grade !== null && s.grade !== undefined ? String(s.grade) : '',
            feedback: s.feedback || '',
          };
        });
      });
      setGradeInputs(initialGrades);
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể tải thông tin khóa học.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const showNotice = (type, text) => setNotice({ type, text });

  // Student enroll directly from CourseDetail if not yet enrolled
  const handleEnrollHere = async () => {
    try {
      const { data } = await axiosClient.post(`/enrollments/${id}`);
      setEnrollment(data);
      showNotice('success', 'Ghi danh thành công. Bạn đã có thể theo dõi tiến độ và nộp bài tập.');
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Không thể ghi danh.');
    }
  };

  // Teacher: Update course info
  const handleUpdateCourse = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.put(`/courses/${id}`, courseForm);
      setEditingCourse(false);
      showNotice('success', 'Đã cập nhật thông tin khóa học.');
      await loadData();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Không thể cập nhật khóa học.');
    }
  };

  // Teacher: Add material
  const handleAddMaterial = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('title', matForm.title);
      formData.append('type', matForm.type);
      if (matForm.type === 'video') formData.append('videoUrl', matForm.videoUrl);
      if (matForm.type === 'reading') formData.append('content', matForm.content);
      if (matForm.type === 'pdf' && matFile) formData.append('file', matFile);

      await axiosClient.post(`/courses/${id}/materials`, formData);
      setMatForm({ title: '', type: 'pdf', videoUrl: '', content: '' });
      setMatFile(null);
      showNotice('success', 'Đã thêm tài liệu vào khóa học.');
      await loadData();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Không thể tải lên tài liệu.');
    }
  };

  // Teacher: Delete material
  const handleDeleteMaterial = async (materialId, title) => {
    if (!window.confirm(`Xác nhận xóa tài liệu "${title}"?`)) return;
    try {
      await axiosClient.delete(`/courses/${id}/materials/${materialId}`);
      showNotice('success', 'Đã xóa tài liệu.');
      await loadData();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Không thể xóa tài liệu.');
    }
  };

  // Student: Toggle material completion
  const handleToggleMaterialComplete = async (materialId) => {
    try {
      const { data } = await axiosClient.put(
        `/enrollments/${id}/complete-material/${materialId}`
      );
      setEnrollment(data);
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Không thể cập nhật tiến độ.');
    }
  };

  // Teacher: Create assignment
  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/assignments', { ...assignForm, courseId: id });
      setAssignForm({ title: '', description: '', dueDate: '' });
      showNotice('success', 'Đã tạo bài tập mới.');
      await loadData();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Không thể tạo bài tập.');
    }
  };

  // Teacher: Delete assignment
  const handleDeleteAssignment = async (assignmentId, title) => {
    if (!window.confirm(`Xác nhận xóa bài tập "${title}"?`)) return;
    try {
      await axiosClient.delete(`/assignments/${assignmentId}`);
      showNotice('success', 'Đã xóa bài tập.');
      await loadData();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Không thể xóa bài tập.');
    }
  };

  // Student: Submit assignment
  const handleSubmitAssignment = async (assignmentId) => {
    setSubmittingAssignId(assignmentId);
    try {
      const formData = new FormData();
      if (submitText[assignmentId]) {
        formData.append('textAnswer', submitText[assignmentId]);
      }
      if (submitFile[assignmentId]) {
        formData.append('file', submitFile[assignmentId]);
      }

      await axiosClient.post(`/assignments/${assignmentId}/submit`, formData);
      setSubmitText((prev) => ({ ...prev, [assignmentId]: '' }));
      setSubmitFile((prev) => ({ ...prev, [assignmentId]: null }));
      showNotice('success', 'Đã nộp bài tập thành công.');
      await loadData();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Không thể nộp bài tập.');
    } finally {
      setSubmittingAssignId(null);
    }
  };

  // Teacher: Grade submission inline
  const handleSaveGrade = async (assignmentId, submissionId) => {
    const input = gradeInputs[submissionId] || { grade: '', feedback: '' };
    const numericGrade = Number(input.grade);
    if (input.grade === '' || Number.isNaN(numericGrade) || numericGrade < 0 || numericGrade > 10) {
      showNotice('error', 'Vui lòng nhập điểm hợp lệ từ 0 đến 10.');
      return;
    }

    setGradingSubId(submissionId);
    try {
      await axiosClient.put(`/assignments/${assignmentId}/grade/${submissionId}`, {
        grade: numericGrade,
        feedback: input.feedback,
      });
      showNotice('success', 'Đã lưu điểm và nhận xét.');
      await loadData();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Không thể lưu điểm.');
    } finally {
      setGradingSubId(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 text-center text-sm text-slate-500">
        Đang tải dữ liệu khóa học...
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center">
        <div className="bg-white p-8 rounded-xl border border-slate-200">
          <p className="text-slate-800 font-medium">{error || 'Không tìm thấy khóa học.'}</p>
          <Link
            to="/"
            className="mt-4 inline-block text-sm font-medium text-[#0056d2] hover:underline"
          >
            Quay lại danh mục khóa học
          </Link>
        </div>
      </div>
    );
  }

  const cover = getCourseCoverStyle(course.category);
  const completedIds = (enrollment?.completedMaterials || []).map((mid) => mid.toString());

  return (
    <div>
      {/* Course Banner Header */}
      <section className={`${cover.bg} text-white`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center gap-1.5 text-xs text-slate-300 mb-3">
            <Link to="/" className="hover:text-white transition">
              Danh mục khóa học
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>{course.category}</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{course.title}</h1>
              <p className="text-slate-200 text-sm sm:text-base mt-2.5 leading-relaxed">
                {course.description}
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300 mt-4">
                <span>
                  Giảng viên: <strong className="text-white">{course.teacher?.fullName}</strong>
                </span>
                <span>{course.materials.length} tài liệu học tập</span>
                <span>{assignments.length} bài tập</span>
              </div>
            </div>

            {/* Right action / progress box */}
            <div className="lg:w-72 shrink-0">
              {user?.role === 'student' && enrollment ? (
                <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl p-4">
                  <div className="flex justify-between items-center text-xs mb-2">
                    <span className="text-slate-200">Tiến độ hoàn thành</span>
                    <span className="font-bold text-white">{enrollment.progress}%</span>
                  </div>
                  <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-400 h-2 rounded-full transition-all"
                      style={{ width: `${enrollment.progress}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-300 mt-2">
                    Đã học {completedIds.length}/{course.materials.length} tài liệu
                  </p>
                </div>
              ) : user?.role === 'student' && !enrollment ? (
                <button
                  onClick={handleEnrollHere}
                  className="w-full bg-white text-slate-900 hover:bg-slate-100 font-semibold py-2.5 px-4 rounded-lg text-sm transition cursor-pointer"
                >
                  Ghi danh vào lớp học
                </button>
              ) : isTeacherOwner ? (
                <button
                  onClick={() => setEditingCourse(!editingCourse)}
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-white/15 hover:bg-white/25 text-white border border-white/20 py-2.5 px-4 rounded-lg text-sm font-medium transition cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                  <span>{editingCourse ? 'Đóng chỉnh sửa' : 'Chỉnh sửa khóa học'}</span>
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {notice && (
          <div
            className={`mb-5 px-4 py-3 rounded-lg text-sm border flex items-center justify-between ${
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

        {/* Inline Course Edit Panel for Teacher Owner */}
        {isTeacherOwner && editingCourse && (
          <form
            onSubmit={handleUpdateCourse}
            className="bg-white p-5 rounded-xl border border-slate-200 mb-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900">Cập nhật thông tin khóa học</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tên khóa học</label>
                <input
                  type="text"
                  required
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Danh mục</label>
                <select
                  value={courseForm.category}
                  onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                  {!categories.some((c) => c.name === courseForm.category) && (
                    <option value={courseForm.category}>{courseForm.category}</option>
                  )}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mô tả</label>
              <textarea
                required
                rows={3}
                value={courseForm.description}
                onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={courseForm.isPublished}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, isPublished: e.target.checked })
                  }
                />
                <span>Hiển thị công khai</span>
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCourse(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0056d2] hover:bg-[#00419e] text-white text-sm font-medium cursor-pointer"
                >
                  Lưu thay đổi
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-200 mb-6 overflow-x-auto">
          <button
            onClick={() => setActiveTab('materials')}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition cursor-pointer ${
              activeTab === 'materials'
                ? 'border-[#0056d2] text-[#0056d2]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Nội dung bài học ({course.materials.length})
          </button>
          <button
            onClick={() => setActiveTab('assignments')}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition cursor-pointer ${
              activeTab === 'assignments'
                ? 'border-[#0056d2] text-[#0056d2]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Bài tập ({assignments.length})
          </button>
          {canManage && (
            <button
              onClick={() => setActiveTab('students')}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition cursor-pointer ${
                activeTab === 'students'
                  ? 'border-[#0056d2] text-[#0056d2]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Sinh viên ghi danh ({students.length})
            </button>
          )}
        </div>

        {/* TAB 1: MATERIALS */}
        {activeTab === 'materials' && (
          <div className="space-y-6">
            {isTeacherOwner && (
              <form
                onSubmit={handleAddMaterial}
                className="bg-white p-5 rounded-xl border border-slate-200 space-y-4"
              >
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-[#0056d2]" />
                  <span>Đăng tải tài liệu mới</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Tiêu đề tài liệu / bài học"
                    value={matForm.title}
                    onChange={(e) => setMatForm({ ...matForm, title: e.target.value })}
                    className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <select
                    value={matForm.type}
                    onChange={(e) => setMatForm({ ...matForm, type: e.target.value })}
                    className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="pdf">Tài liệu PDF / Tệp đính kèm</option>
                    <option value="video">Liên kết Video bài giảng</option>
                    <option value="reading">Bài đọc văn bản</option>
                  </select>
                </div>

                {matForm.type === 'pdf' && (
                  <div>
                    <input
                      type="file"
                      required
                      accept=".pdf,.doc,.docx,.zip,.rar,.png,.jpg,.jpeg"
                      onChange={(e) => setMatFile(e.target.files[0])}
                      className="block w-full text-sm text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Hỗ trợ: PDF, DOC, DOCX, ZIP, RAR, PNG, JPG (tối đa 10MB)
                    </p>
                  </div>
                )}
                {matForm.type === 'video' && (
                  <input
                    type="url"
                    required
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={matForm.videoUrl}
                    onChange={(e) => setMatForm({ ...matForm, videoUrl: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                )}
                {matForm.type === 'reading' && (
                  <textarea
                    required
                    rows={4}
                    placeholder="Nhập nội dung bài đọc..."
                    value={matForm.content}
                    onChange={(e) => setMatForm({ ...matForm, content: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                )}

                <button
                  type="submit"
                  className="bg-[#0056d2] hover:bg-[#00419e] text-white px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer"
                >
                  Thêm tài liệu
                </button>
              </form>
            )}

            {course.materials.length === 0 ? (
              <div className="bg-white p-10 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
                Chưa có tài liệu nào trong khóa học này.
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
                {course.materials.map((m, idx) => {
                  const isDone = completedIds.includes(m._id.toString());
                  const embedUrl = m.type === 'video' ? getYouTubeEmbedUrl(m.videoUrl) : null;
                  const isExpanded = expandedMaterialId === m._id;

                  return (
                    <div key={m._id} className="p-4 sm:p-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                            {m.type === 'pdf' && <FileText className="w-4 h-4 text-rose-600" />}
                            {m.type === 'video' && <Video className="w-4 h-4 text-[#0056d2]" />}
                            {m.type === 'reading' && <BookOpen className="w-4 h-4 text-emerald-600" />}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-medium text-slate-400">
                                Bài {idx + 1}
                              </span>
                              <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                {m.type === 'pdf'
                                  ? 'Tài liệu'
                                  : m.type === 'video'
                                  ? 'Video'
                                  : 'Bài đọc'}
                              </span>
                            </div>
                            <h4 className="font-semibold text-slate-900 mt-0.5">{m.title}</h4>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {m.type === 'pdf' && m.fileUrl && (
                            <a
                              href={`${SERVER_URL}${m.fileUrl}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Tải tài liệu</span>
                            </a>
                          )}

                          {m.type === 'video' && (
                            <>
                              {embedUrl && (
                                <button
                                  onClick={() =>
                                    setExpandedMaterialId(isExpanded ? null : m._id)
                                  }
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                                >
                                  <span>{isExpanded ? 'Ẩn video' : 'Xem video'}</span>
                                  {isExpanded ? (
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
                              <a
                                href={m.videoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Mở link</span>
                              </a>
                            </>
                          )}

                          {m.type === 'reading' && (
                            <button
                              onClick={() => setExpandedMaterialId(isExpanded ? null : m._id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                            >
                              <span>{isExpanded ? 'Thu gọn' : 'Đọc bài'}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}

                          {user?.role === 'student' && enrollment && (
                            <button
                              onClick={() => handleToggleMaterialComplete(m._id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                                isDone
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {isDone ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Đã hoàn thành</span>
                                </>
                              ) : (
                                <>
                                  <Circle className="w-3.5 h-3.5" />
                                  <span>Đánh dấu hoàn thành</span>
                                </>
                              )}
                            </button>
                          )}

                          {isTeacherOwner && (
                            <button
                              onClick={() => handleDeleteMaterial(m._id, m.title)}
                              className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Xóa tài liệu"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expanded Content */}
                      {isExpanded && m.type === 'reading' && (
                        <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                          {m.content}
                        </div>
                      )}

                      {isExpanded && embedUrl && (
                        <div className="mt-4 aspect-video max-w-3xl rounded-lg overflow-hidden border border-slate-200 bg-black">
                          <iframe
                            src={embedUrl}
                            title={m.title}
                            className="w-full h-full"
                            allowFullScreen
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ASSIGNMENTS */}
        {activeTab === 'assignments' && (
          <div className="space-y-6">
            {isTeacherOwner && (
              <form
                onSubmit={handleCreateAssignment}
                className="bg-white p-5 rounded-xl border border-slate-200 space-y-4"
              >
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-[#0056d2]" />
                  <span>Tạo bài tập mới</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Tiêu đề bài tập"
                    value={assignForm.title}
                    onChange={(e) => setAssignForm({ ...assignForm, title: e.target.value })}
                    className="md:col-span-2 px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    type="date"
                    required
                    value={assignForm.dueDate}
                    onChange={(e) => setAssignForm({ ...assignForm, dueDate: e.target.value })}
                    className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <textarea
                  required
                  rows={3}
                  placeholder="Mô tả yêu cầu bài tập..."
                  value={assignForm.description}
                  onChange={(e) =>
                    setAssignForm({ ...assignForm, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <button
                  type="submit"
                  className="bg-[#0056d2] hover:bg-[#00419e] text-white px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer"
                >
                  Tạo bài tập
                </button>
              </form>
            )}

            {assignments.length === 0 ? (
              <div className="bg-white p-10 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
                Chưa có bài tập nào được giao trong khóa học này.
              </div>
            ) : (
              assignments.map((assign) => {
                const mySub = assign.submissions?.find(
                  (s) => s.student?._id === user?._id || s.student === user?._id
                );
                const isOverdue = new Date(assign.dueDate) < new Date();

                return (
                  <div
                    key={assign._id}
                    className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900">{assign.title}</h3>
                        <p className="text-sm text-slate-600 mt-1 whitespace-pre-line">
                          {assign.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded ${
                            isOverdue
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          Hạn nộp: {new Date(assign.dueDate).toLocaleDateString('vi-VN')}
                        </span>
                        {isTeacherOwner && (
                          <button
                            onClick={() => handleDeleteAssignment(assign._id, assign.title)}
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Xóa bài tập"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Student Submission Section */}
                    {user?.role === 'student' && (
                      <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg space-y-3">
                        {!enrollment ? (
                          <p className="text-sm text-slate-600">
                            Bạn cần ghi danh vào khóa học để nộp bài tập.
                          </p>
                        ) : (
                          <>
                            {mySub && (
                              <div className="bg-white border border-slate-200 p-3.5 rounded-lg text-sm space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-medium text-emerald-700">
                                    Đã nộp bài lúc{' '}
                                    {new Date(mySub.submittedAt).toLocaleString('vi-VN')}
                                  </span>
                                  <span className="font-semibold text-slate-900">
                                    Điểm:{' '}
                                    {mySub.grade !== null && mySub.grade !== undefined
                                      ? `${mySub.grade} / 10`
                                      : 'Chưa chấm'}
                                  </span>
                                </div>
                                {mySub.textAnswer && (
                                  <p className="text-slate-600 text-xs">
                                    <strong>Nội dung đã nộp:</strong> {mySub.textAnswer}
                                  </p>
                                )}
                                {mySub.fileUrl && (
                                  <a
                                    href={`${SERVER_URL}${mySub.fileUrl}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0056d2] hover:underline"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    Xem tệp đã nộp
                                  </a>
                                )}
                                {mySub.feedback && (
                                  <p className="text-xs bg-blue-50 text-slate-800 p-2.5 rounded border border-blue-100 mt-1">
                                    <strong>Nhận xét của giảng viên:</strong> {mySub.feedback}
                                  </p>
                                )}
                              </div>
                            )}

                            <textarea
                              rows={2}
                              placeholder="Nhập câu trả lời dạng văn bản..."
                              value={submitText[assign._id] || ''}
                              onChange={(e) =>
                                setSubmitText({ ...submitText, [assign._id]: e.target.value })
                              }
                              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                            />
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <input
                                type="file"
                                onChange={(e) =>
                                  setSubmitFile({
                                    ...submitFile,
                                    [assign._id]: e.target.files[0],
                                  })
                                }
                                className="text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-white file:border file:border-slate-300 file:text-slate-700"
                              />
                              <button
                                disabled={submittingAssignId === assign._id}
                                onClick={() => handleSubmitAssignment(assign._id)}
                                className="bg-[#0056d2] hover:bg-[#00419e] disabled:opacity-60 text-white px-4 py-2 rounded-lg text-xs font-medium transition cursor-pointer"
                              >
                                {submittingAssignId === assign._id
                                  ? 'Đang nộp...'
                                  : mySub
                                  ? 'Cập nhật bài nộp'
                                  : 'Nộp bài tập'}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {/* Teacher Grading Section */}
                    {isTeacherOwner && (
                      <div className="border-t border-slate-200 pt-4">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
                          Bài nộp của sinh viên ({assign.submissions?.length || 0})
                        </h4>

                        {!assign.submissions?.length ? (
                          <p className="text-sm text-slate-500">Chưa có sinh viên nào nộp bài.</p>
                        ) : (
                          <div className="space-y-3">
                            {assign.submissions.map((sub) => {
                              const inputVal = gradeInputs[sub._id] || {
                                grade: '',
                                feedback: '',
                              };

                              return (
                                <div
                                  key={sub._id}
                                  className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3"
                                >
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div>
                                      <p className="text-sm font-semibold text-slate-900">
                                        {sub.student?.fullName}
                                      </p>
                                      <p className="text-xs text-slate-500">
                                        {sub.student?.email} · Nộp lúc{' '}
                                        {new Date(sub.submittedAt).toLocaleString('vi-VN')}
                                      </p>
                                    </div>
                                    <span
                                      className={`self-start text-xs font-semibold px-2.5 py-1 rounded ${
                                        sub.grade !== null && sub.grade !== undefined
                                          ? 'bg-emerald-50 text-emerald-700'
                                          : 'bg-amber-50 text-amber-700'
                                      }`}
                                    >
                                      {sub.grade !== null && sub.grade !== undefined
                                        ? `Điểm: ${sub.grade}/10`
                                        : 'Chưa chấm'}
                                    </span>
                                  </div>

                                  {sub.textAnswer && (
                                    <p className="text-sm text-slate-700 bg-white p-3 rounded border border-slate-200 whitespace-pre-line">
                                      {sub.textAnswer}
                                    </p>
                                  )}

                                  {sub.fileUrl && (
                                    <a
                                      href={`${SERVER_URL}${sub.fileUrl}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0056d2] hover:underline"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                      Tải tệp bài làm
                                    </a>
                                  )}

                                  {/* Inline Grade Form */}
                                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-200">
                                    <input
                                      type="number"
                                      min="0"
                                      max="10"
                                      step="0.5"
                                      placeholder="Điểm (0-10)"
                                      value={inputVal.grade}
                                      onChange={(e) =>
                                        setGradeInputs({
                                          ...gradeInputs,
                                          [sub._id]: { ...inputVal, grade: e.target.value },
                                        })
                                      }
                                      className="sm:w-28 px-3 py-1.5 border border-slate-300 rounded-md bg-white text-sm"
                                    />
                                    <input
                                      type="text"
                                      placeholder="Nhận xét cho sinh viên..."
                                      value={inputVal.feedback}
                                      onChange={(e) =>
                                        setGradeInputs({
                                          ...gradeInputs,
                                          [sub._id]: { ...inputVal, feedback: e.target.value },
                                        })
                                      }
                                      className="flex-1 px-3 py-1.5 border border-slate-300 rounded-md bg-white text-sm"
                                    />
                                    <button
                                      disabled={gradingSubId === sub._id}
                                      onClick={() => handleSaveGrade(assign._id, sub._id)}
                                      className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white rounded-md text-xs font-medium cursor-pointer shrink-0"
                                    >
                                      {gradingSubId === sub._id ? 'Đang lưu...' : 'Lưu điểm'}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: ENROLLED STUDENTS */}
        {activeTab === 'students' && canManage && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            {students.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                Chưa có sinh viên nào ghi danh vào lớp học này.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-medium">Họ và tên</th>
                      <th className="px-4 py-3 font-medium">Email</th>
                      <th className="px-4 py-3 font-medium">Ngày ghi danh</th>
                      <th className="px-4 py-3 font-medium">Tiến độ học tập</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((en) => (
                      <tr key={en._id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {en.student?.fullName}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{en.student?.email}</td>
                        <td className="px-4 py-3 text-slate-500">
                          {new Date(en.createdAt).toLocaleDateString('vi-VN')}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3 max-w-[200px]">
                            <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                              <div
                                className="bg-[#0056d2] h-2 rounded-full"
                                style={{ width: `${en.progress}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold text-slate-800 w-9 text-right">
                              {en.progress}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
