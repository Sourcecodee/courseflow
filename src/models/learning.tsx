const mongoose = require('mongoose');
const { randomUUID } = require('node:crypto');

const base = { timestamps: true, minimize: false };

const Lesson = mongoose.model('Lesson', new mongoose.Schema({
  uuid: { type: String, required: true, unique: true, immutable: true, default: () => randomUUID() },
  courseId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  section: { type: String, default: 'Getting started' },
  order: { type: Number, default: 0 },
  type: { type: String, enum: ['video', 'article', 'quiz'], default: 'video' },
  videoUrl: { type: String, default: '' },
  duration: { type: String, default: '5:00' },
  preview: { type: Boolean, default: false },
  resources: { type: Array, default: [] },
}, base));

const Enrollment = mongoose.model('Enrollment', new mongoose.Schema({
  uuid: { type: String, required: true, unique: true, immutable: true, default: () => randomUUID() },
  userId: { type: String, required: true, index: true },
  courseId: { type: String, required: true, index: true },
  progress: { type: Number, default: 0 },
  completedLessons: { type: Number, default: 0 },
  totalLessons: { type: Number, default: 0 },
  enrolledAt: { type: Date, default: Date.now },
  lastAccessed: { type: Date, default: Date.now },
  certificateEarned: { type: Boolean, default: false },
}, base));

const Assignment = mongoose.model('Assignment', new mongoose.Schema({
  uuid: { type: String, required: true, unique: true, immutable: true, default: () => randomUUID() },
  courseId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  dueDate: { type: Date, required: true },
  points: { type: Number, default: 100 },
}, base));

const AssignmentSubmission = mongoose.model('AssignmentSubmission', new mongoose.Schema({
  assignmentId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  content: { type: String, default: '' },
  status: { type: String, enum: ['submitted', 'graded'], default: 'submitted' },
  grade: { type: Number, default: null },
  submittedAt: { type: Date, default: Date.now },
}, base));

const Quiz = mongoose.model('Quiz', new mongoose.Schema({
  uuid: { type: String, required: true, unique: true, immutable: true, default: () => randomUUID() },
  courseId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  duration: { type: String, default: '15 min' },
  questions: { type: Array, default: [] },
}, base));

const QuizAttempt = mongoose.model('QuizAttempt', new mongoose.Schema({
  quizId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  score: { type: Number, required: true },
  answers: { type: Array, default: [] },
  submittedAt: { type: Date, default: Date.now },
}, base));

const Certificate = mongoose.model('Certificate', new mongoose.Schema({
  uuid: { type: String, required: true, unique: true, immutable: true, default: () => randomUUID() },
  userId: { type: String, required: true, index: true },
  courseId: { type: String, required: true, index: true },
  credentialId: { type: String, required: true, unique: true },
  grade: { type: String, default: 'Pass' },
  issuedAt: { type: Date, default: Date.now },
}, base));

const LessonProgress = mongoose.model('LessonProgress', new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  lessonId: { type: String, required: true, index: true },
  completedAt: { type: Date, default: Date.now },
}, base));

module.exports = {
  Lesson, Enrollment, Assignment, AssignmentSubmission, Quiz, QuizAttempt, Certificate, LessonProgress,
};
