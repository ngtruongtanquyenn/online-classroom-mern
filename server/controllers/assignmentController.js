import Assignment from '../models/Assignment.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';

// @desc    Giảng viên tạo bài tập mới trong khóa học
// @route   POST /api/assignments
export const createAssignment = async (req, res, next) => {
  try {
    const { courseId, title, description, dueDate } = req.body;

    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404);
      throw new Error('Không tìm thấy khóa học');
    }

    if (course.teacher.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Bạn không phải giảng viên của khóa học này');
    }

    const assignment = await Assignment.create({
      course: courseId,
      title,
      description,
      dueDate,
    });

    res.status(201).json(assignment);
  } catch (error) {
    next(error);
  }
};

// @desc    Xóa bài tập (Teacher sở hữu hoặc Admin)
// @route   DELETE /api/assignments/:id
export const deleteAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id).populate('course');
    if (!assignment) {
      res.status(404);
      throw new Error('Không tìm thấy bài tập');
    }

    if (
      assignment.course.teacher.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      res.status(403);
      throw new Error('Không có quyền xóa bài tập này');
    }

    await assignment.deleteOne();
    res.json({ message: 'Đã xóa bài tập thành công' });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy danh sách bài tập của một khóa học
// @route   GET /api/assignments/course/:courseId
export const getAssignmentsByCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) {
      res.status(404);
      throw new Error('Không tìm thấy khóa học');
    }

    const assignments = await Assignment.find({ course: req.params.courseId })
      .populate('submissions.student', 'fullName email')
      .sort('-createdAt')
      .lean();

    const isOwnerOrAdmin =
      req.user.role === 'admin' ||
      course.teacher.toString() === req.user._id.toString();

    if (isOwnerOrAdmin) {
      return res.json(assignments);
    }

    // Sinh viên chỉ xem được bài nộp của chính mình
    const sanitized = assignments.map((a) => ({
      ...a,
      submissions: (a.submissions || []).filter(
        (s) => s.student?._id?.toString() === req.user._id.toString()
      ),
    }));

    res.json(sanitized);
  } catch (error) {
    next(error);
  }
};

// @desc    Sinh viên nộp bài tập (Upload file hoặc text)
// @route   POST /api/assignments/:id/submit
export const submitAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      res.status(404);
      throw new Error('Không tìm thấy bài tập');
    }

    const enrolled = await Enrollment.findOne({
      student: req.user._id,
      course: assignment.course,
    });
    if (!enrolled) {
      res.status(403);
      throw new Error('Bạn cần ghi danh vào khóa học trước khi nộp bài');
    }

    const { textAnswer } = req.body;
    const fileUrl = req.file ? `/uploads/${req.file.filename}` : undefined;

    if (!textAnswer?.trim() && !fileUrl) {
      res.status(400);
      throw new Error('Vui lòng nhập nội dung hoặc đính kèm tệp bài làm');
    }

    const existingIndex = assignment.submissions.findIndex(
      (sub) => sub.student.toString() === req.user._id.toString()
    );

    if (existingIndex !== -1) {
      if (textAnswer !== undefined) {
        assignment.submissions[existingIndex].textAnswer = textAnswer;
      }
      if (fileUrl) assignment.submissions[existingIndex].fileUrl = fileUrl;
      assignment.submissions[existingIndex].submittedAt = Date.now();
    } else {
      assignment.submissions.push({
        student: req.user._id,
        textAnswer,
        fileUrl,
      });
    }

    await assignment.save();
    res.json({ message: 'Nộp bài thành công', assignment });
  } catch (error) {
    next(error);
  }
};

// @desc    Giảng viên chấm điểm bài nộp của sinh viên
// @route   PUT /api/assignments/:id/grade/:submissionId
export const gradeSubmission = async (req, res, next) => {
  try {
    const { grade, feedback } = req.body;
    const numericGrade = Number(grade);

    if (Number.isNaN(numericGrade) || numericGrade < 0 || numericGrade > 10) {
      res.status(400);
      throw new Error('Điểm số phải là số từ 0 đến 10');
    }

    const assignment = await Assignment.findById(req.params.id).populate('course');
    if (!assignment) {
      res.status(404);
      throw new Error('Không tìm thấy bài tập');
    }

    if (assignment.course.teacher.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Không có quyền chấm điểm bài tập này');
    }

    const submission = assignment.submissions.id(req.params.submissionId);
    if (!submission) {
      res.status(404);
      throw new Error('Không tìm thấy bài nộp của sinh viên');
    }

    submission.grade = numericGrade;
    submission.feedback = feedback || '';

    await assignment.save();
    res.json({ message: 'Đã lưu điểm thành công', submission });
  } catch (error) {
    next(error);
  }
};
