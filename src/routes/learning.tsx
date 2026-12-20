const router = require('express').Router();
const { authenticateUser } = require('../middleware/authenticate');
const { allowedTo } = require('../middleware/allowedTo');
const {
  listLessons, getLesson, createLesson, updateLesson, deleteLesson, toggleLessonComplete,
  myEnrollments, enrollmentForCourse, enroll,
  myAssignments, submitAssignment,
  myQuizzes, getQuiz, attemptQuiz,
  myCertificates, analytics,
  catalogUsers, catalogInstructors, catalogActivity, catalogCategories, courseReviews, appNotifications,
} = require('../controllers/learning.controller');

const auth = authenticateUser;

router.get('/categories', catalogCategories);
router.get('/courses/:courseId/lessons', listLessons);
router.get('/courses/:id/reviews', courseReviews);

router.get('/lessons/:id', auth, getLesson);
router.post('/lessons', auth, allowedTo('admin', 'instructor'), createLesson);
router.put('/lessons/:id', auth, allowedTo('admin', 'instructor'), updateLesson);
router.delete('/lessons/:id', auth, allowedTo('admin', 'instructor'), deleteLesson);
router.patch('/lessons/:id/complete', auth, toggleLessonComplete);

router.get('/enrollments', auth, myEnrollments);
router.post('/enrollments', auth, enroll);
router.get('/enrollments/:courseId', auth, enrollmentForCourse);

router.get('/assignments', auth, myAssignments);
router.post('/assignments/:id/submit', auth, submitAssignment);

router.get('/quizzes', auth, myQuizzes);
router.get('/quizzes/:id', auth, getQuiz);
router.post('/quizzes/:id/attempt', auth, attemptQuiz);

router.get('/certificates', auth, myCertificates);

router.get('/analytics', auth, analytics);
router.get('/notifications', auth, appNotifications);

router.get('/users', auth, allowedTo('admin', 'instructor'), catalogUsers);
router.get('/instructors', auth, catalogInstructors);
router.get('/activity-logs', auth, allowedTo('admin'), catalogActivity);

module.exports = router;
