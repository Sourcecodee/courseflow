import type { RequestHandler } from 'express';

const {
  Lesson, Enrollment, Assignment, AssignmentSubmission, Quiz, QuizAttempt, Certificate, LessonProgress,
} = require('../models/learning');
const Course = require('../models/course');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

const id = (doc: any) => (doc?._id ? doc._id.toString() : String(doc?._id ?? ''));
const userId = (req: any) => req.user?._id?.toString() ?? req.session?.userId ?? '';

const lessonDto = (l: any, completed = false) => ({
  id: id(l), courseId: l.courseId, title: l.title, description: l.description,
  section: l.section, order: l.order, type: l.type, videoUrl: l.videoUrl,
  duration: l.duration, preview: l.preview, resources: l.resources ?? [], completed,
});

const enrollmentDto = (e: any) => ({
  id: id(e), courseId: e.courseId, progress: e.progress,
  completedLessons: e.completedLessons, totalLessons: e.totalLessons,
  enrolledAt: e.enrolledAt, lastAccessed: e.lastAccessed,
  certificateEarned: e.certificateEarned,
});

/* ----------------------------- Lessons ---------------------------------- */

const listLessons: RequestHandler = async (req: any, res) => {
  try {
    const lessons = await Lesson.find({ courseId: req.params.courseId }).sort({ order: 1 });
    const completed = req.session?.userId
      ? await LessonProgress.find({ userId: req.session.userId }).select('lessonId')
      : [];
    const done = new Set(completed.map((c: any) => c.lessonId));
    res.json(lessons.map((l: any) => lessonDto(l, done.has(id(l)))));
  } catch (error) {
    res.status(500).json({ message: 'Unable to load lessons' });
  }
};

const getLesson: RequestHandler = async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) return res.status(404).json({ message: 'Lesson not found' });
    res.json(lessonDto(lesson));
  } catch {
    res.status(400).json({ message: 'Invalid lesson id' });
  }
};

const createLesson: RequestHandler = async (req, res) => {
  try {
    const { courseId, title, section, type, videoUrl, duration, preview, description } = req.body ?? {};
    if (!courseId || !title) return res.status(400).json({ message: 'courseId and title are required' });
    const order = await Lesson.countDocuments({ courseId });
    const lesson = await Lesson.create({
      courseId, title, section: section ?? 'Getting started', type: type ?? 'video',
      videoUrl: videoUrl ?? '', duration: duration ?? '5:00', preview: !!preview,
      description: description ?? '', order,
    });
    res.status(201).json(lessonDto(lesson));
  } catch (error) {
    res.status(400).json({ message: error instanceof Error ? error.message : 'Unable to create lesson' });
  }
};

const updateLesson: RequestHandler = async (req, res) => {
  try {
    const lesson = await Lesson.findByIdAndUpdate(req.params.id, req.body ?? {}, { new: true, runValidators: true });
    if (!lesson) return res.status(404).json({ message: 'Lesson not found' });
    res.json(lessonDto(lesson));
  } catch (error) {
    res.status(400).json({ message: error instanceof Error ? error.message : 'Unable to update lesson' });
  }
};

const deleteLesson: RequestHandler = async (req, res) => {
  try {
    const lesson = await Lesson.findByIdAndDelete(req.params.id);
    if (!lesson) return res.status(404).json({ message: 'Lesson not found' });
    await LessonProgress.deleteMany({ lessonId: req.params.id });
    res.json({ message: 'Lesson deleted successfully' });
  } catch {
    res.status(400).json({ message: 'Unable to delete lesson' });
  }
};

const toggleLessonComplete: RequestHandler = async (req: any, res) => {
  try {
    const uid = userId(req);
    if (!uid) return res.status(401).json({ message: 'Authentication required' });
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) return res.status(404).json({ message: 'Lesson not found' });

    const existing = await LessonProgress.findOne({ userId: uid, lessonId: req.params.id });
    if (existing) await LessonProgress.deleteOne({ _id: existing._id });
    else await LessonProgress.create({ userId: uid, lessonId: req.params.id });

    const total = await Lesson.countDocuments({ courseId: lesson.courseId });
    const done = await LessonProgress.countDocuments({ userId: uid, lessonId: { $in: (await Lesson.find({ courseId: lesson.courseId }).select('_id')).map((l: any) => id(l)) } });
    const enrollment = await Enrollment.findOne({ userId: uid, courseId: lesson.courseId });
    const progress = total ? Math.round((done / total) * 100) : 0;
    if (enrollment) {
      enrollment.completedLessons = done;
      enrollment.totalLessons = total;
      enrollment.progress = progress;
      enrollment.lastAccessed = new Date();
      await enrollment.save();
    }
    res.json({ completed: !existing, completedLessons: done, totalLessons: total, progress });
  } catch {
    res.status(500).json({ message: 'Unable to update progress' });
  }
};

/* --------------------------- Enrollments -------------------------------- */

const myEnrollments: RequestHandler = async (req: any, res) => {
  try {
    const enrollments = await Enrollment.find({ userId: userId(req) }).sort({ enrolledAt: -1 });
    res.json(enrollments.map(enrollmentDto));
  } catch {
    res.status(500).json({ message: 'Unable to load enrollments' });
  }
};

const enrollmentForCourse: RequestHandler = async (req: any, res) => {
  try {
    const enrollment = await Enrollment.findOne({ userId: userId(req), courseId: req.params.courseId });
    if (!enrollment) return res.status(404).json({ message: 'Not enrolled in this course' });
    res.json(enrollmentDto(enrollment));
  } catch {
    res.status(400).json({ message: 'Unable to load enrollment' });
  }
};

const enroll: RequestHandler = async (req: any, res) => {
  try {
    const courseId = req.body?.courseId;
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    const uid = userId(req);
    let enrollment = await Enrollment.findOne({ userId: uid, courseId });
    if (!enrollment) {
      const total = await Lesson.countDocuments({ courseId });
      enrollment = await Enrollment.create({ userId: uid, courseId, totalLessons: total });
    }
    res.status(201).json(enrollmentDto(enrollment));
  } catch {
    res.status(400).json({ message: 'Unable to enroll' });
  }
};

/* --------------------------- Assignments -------------------------------- */

const myAssignments: RequestHandler = async (req: any, res) => {
  try {
    const uid = userId(req);
    const enrollments = await Enrollment.find({ userId: uid }).select('courseId');
    const courseIds = enrollments.map((e: any) => e.courseId);
    const assignments = await Assignment.find({ courseId: { $in: courseIds } }).sort({ dueDate: 1 });
    const submissions = await AssignmentSubmission.find({ userId: uid });
    const byAssignment = new Map(submissions.map((s: any) => [s.assignmentId, s]));
    res.json(assignments.map((a: any) => {
      const sub: any = byAssignment.get(id(a));
      let status = sub?.status ?? 'pending';
      if (!sub && new Date(a.dueDate) < new Date()) status = 'overdue';
      return {
        id: id(a), title: a.title, courseId: a.courseId, description: a.description,
        dueDate: a.dueDate, points: a.points, status, grade: sub?.grade ?? undefined,
      };
    }));
  } catch {
    res.status(500).json({ message: 'Unable to load assignments' });
  }
};

const submitAssignment: RequestHandler = async (req: any, res) => {
  try {
    const uid = userId(req);
    const content = req.body?.content ?? '';
    let submission = await AssignmentSubmission.findOne({ assignmentId: req.params.id, userId: uid });
    if (submission) {
      submission.content = content;
      submission.status = 'submitted';
      submission.grade = null;
      await submission.save();
    } else {
      submission = await AssignmentSubmission.create({ assignmentId: req.params.id, userId: uid, content });
    }
    res.json({ success: true, message: 'Assignment submitted', id: id(submission) });
  } catch {
    res.status(400).json({ message: 'Unable to submit assignment' });
  }
};

/* ------------------------------ Quizzes --------------------------------- */

const quizDto = (q: any, attempts: any[] = [], includeAnswers = false) => ({
  id: id(q), courseId: q.courseId, title: q.title, duration: q.duration,
  questions: includeAnswers ? q.questions : (q.questions ?? []).map((question: any) => ({
    id: question.id, prompt: question.prompt, options: question.options,
  })),
  attempts: attempts.length,
  bestScore: attempts.length ? Math.max(...attempts.map((a: any) => a.score)) : undefined,
  status: attempts.length ? 'completed' : 'not_started',
});

const myQuizzes: RequestHandler = async (req: any, res) => {
  try {
    const uid = userId(req);
    const enrollments = await Enrollment.find({ userId: uid }).select('courseId');
    const courseIds = enrollments.map((e: any) => e.courseId);
    const quizzes = await Quiz.find({ courseId: { $in: courseIds } });
    const attempts = await QuizAttempt.find({ userId: uid });
    res.json(quizzes.map((q: any) => quizDto(q, attempts.filter((a: any) => a.quizId === id(q)))));
  } catch {
    res.status(500).json({ message: 'Unable to load quizzes' });
  }
};

const getQuiz: RequestHandler = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    res.json(quizDto(quiz));
  } catch {
    res.status(400).json({ message: 'Invalid quiz id' });
  }
};

const attemptQuiz: RequestHandler = async (req: any, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    const answers = req.body?.answers ?? [];
    let correct = 0;
    (quiz.questions ?? []).forEach((question: any, i: number) => {
      if (answers[i] === question.answer) correct += 1;
    });
    const score = (quiz.questions ?? []).length ? Math.round((correct / quiz.questions.length) * 100) : 0;
    await QuizAttempt.create({ quizId: req.params.id, userId: userId(req), score, answers });
    res.json({ score, correct, total: (quiz.questions ?? []).length });
  } catch {
    res.status(400).json({ message: 'Unable to submit quiz' });
  }
};

/* ---------------------------- Certificates ------------------------------ */

const myCertificates: RequestHandler = async (req: any, res) => {
  try {
    const certificates = await Certificate.find({ userId: userId(req) }).sort({ issuedAt: -1 });
    res.json(certificates.map((c: any) => ({
      id: id(c), courseId: c.courseId, issuedAt: c.issuedAt,
      credentialId: c.credentialId, grade: c.grade,
    })));
  } catch {
    res.status(500).json({ message: 'Unable to load certificates' });
  }
};

/* ------------------------------ Analytics -------------------------------- */

const analytics: RequestHandler = async (req: any, res) => {
  try {
    const role = req.user?.role;
    const courses = await Course.find();
    const enrollments = await Enrollment.find();
    const users = await User.find().select('role');
    const progress = await LessonProgress.find();
    const relevant = role === 'instructor'
      ? courses.filter((c: any) => c.instructor === req.user.fName)
      : courses;
    const revenue = relevant.reduce((sum: number, c: any) => sum + c.price * c.students * 0.1, 0);

    const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const byMonth = (dates: any[]) => {
      const counts = Array(12).fill(0);
      dates.forEach((item: any) => {
        const date = new Date(item.createdAt ?? item.enrolledAt ?? item.completedAt);
        if (!Number.isNaN(date.getTime())) counts[date.getMonth()] += 1;
      });
      return counts;
    };
    const enrollmentCounts = byMonth(enrollments);
    const completionCounts = byMonth(progress);

    const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const weekdays = Array(7).fill(0);
    progress.forEach((item: any) => {
      const day = new Date(item.completedAt).getDay();
      weekdays[(day + 6) % 7] += 1;
    });

    const categoryTotals = new Map<string, number>();
    relevant.forEach((c: any) => categoryTotals.set(c.category, (categoryTotals.get(c.category) ?? 0) + 1));
    const palette = ['#D84E28', '#D98A1E', '#7FAF72', '#57968D', '#E88A6C'];
    const totalCourses = relevant.length || 1;

    res.json({
      courses: relevant.length,
      students: enrollments.length,
      instructors: users.filter((u: any) => u.role === 'instructor').length,
      revenue: Math.round(revenue),
      averageRating: relevant.length ? relevant.reduce((a: number, c: any) => a + c.rating, 0) / relevant.length : 0,
      revenueSeries: monthLabels.map((label, i) => ({ label, value: Math.round((revenue / 12) * (0.7 + (i % 5) * 0.15)) })),
      enrollmentSeries: monthLabels.map((label, i) => ({ label, value: enrollmentCounts[i] })),
      weeklyActivity: weekdayLabels.map((label, i) => ({ label, value: weekdays[i] })),
      categoryBreakdown: [...categoryTotals.entries()].map(([name, count], i) => ({
        name, value: Math.round((count / totalCourses) * 100), color: palette[i % palette.length],
      })),
    });
  } catch {
    res.status(500).json({ message: 'Unable to load analytics' });
  }
};

const catalogCategories: RequestHandler = async (_req, res) => {
  try {
    const categories = await Course.distinct('category');
    res.json(categories.filter(Boolean).sort());
  } catch {
    res.status(500).json({ message: 'Unable to load categories' });
  }
};

const courseReviews: RequestHandler = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    res.json([]);
  } catch {
    res.status(400).json({ message: 'Unable to load reviews' });
  }
};

const appNotifications: RequestHandler = async (req: any, res) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(5);
    res.json(logs.map((log: any) => ({
      id: id(log),
      title: (log.action ?? '').replace(/[._]/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()),
      body: log.details?.target ? String(log.details.target) : 'Recent platform activity',
      tone: log.action?.includes('failed') ? 'warning' : 'info',
    })));
  } catch {
    res.status(500).json({ message: 'Unable to load notifications' });
  }
};

/* ------------------------------- Catalog --------------------------------- */

const catalogUsers: RequestHandler = async (_req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json(users.map((u: any) => ({
      id: id(u), name: u.fName, email: u.email, role: u.role === 'user' ? 'student' : u.role,
      avatarColor: '#D98A1E', joinedAt: u.createdAt, status: 'active',
    })));
  } catch {
    res.status(500).json({ message: 'Unable to load users' });
  }
};

const catalogInstructors: RequestHandler = async (_req, res) => {
  try {
    const courses = await Course.find();
    const seen = new Map<string, any>();
    courses.forEach((c: any) => {
      const data = c.instructorData ?? { name: c.instructor };
      if (data?.name && !seen.has(data.name)) {
        seen.set(data.name, { ...data, id: data.id ?? data.name });
      }
    });
    res.json([...seen.values()]);
  } catch {
    res.status(500).json({ message: 'Unable to load instructors' });
  }
};

const catalogActivity: RequestHandler = async (_req, res) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100).populate('userId', 'fName email');
    res.json(logs.map((log: any) => {
      const [action, ...rest] = (log.action ?? '').split('.');
      return {
        id: id(log),
        user: log.userId?.fName ?? 'System',
        avatarColor: '#D98A1E',
        action: action.replace(/_/g, ' '),
        target: rest.join('.') || log.details?.target || '',
        category: action === 'login' || action === 'logout' ? 'auth' : action === 'user' ? 'user' : action === 'system' ? 'system' : 'course',
        ip: log.originIp ?? '',
        timestamp: log.createdAt,
      };
    }));
  } catch {
    res.status(500).json({ message: 'Unable to load activity logs' });
  }
};

module.exports = {
  listLessons, getLesson, createLesson, updateLesson, deleteLesson, toggleLessonComplete,
  myEnrollments, enrollmentForCourse, enroll,
  myAssignments, submitAssignment,
  myQuizzes, getQuiz, attemptQuiz,
  myCertificates, analytics,
  catalogUsers, catalogInstructors, catalogActivity, catalogCategories, courseReviews, appNotifications,
};
