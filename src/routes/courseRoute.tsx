const courseRoute = require('express').Router();
const { createCourse, getAllCourses, getCourse, updateCourse, deleteCourse } = require('../controllers/course.controller');
const { authenticateUser } = require('../middleware/authenticate');
const { allowedTo } = require('../middleware/allowedTo');

courseRoute.post('/', authenticateUser, allowedTo('admin', 'instructor'), createCourse);

courseRoute.get('/', getAllCourses);

courseRoute.get('/:id', getCourse);

courseRoute.put('/:id', authenticateUser, allowedTo('admin', 'instructor'), updateCourse);

courseRoute.delete('/:id', authenticateUser, allowedTo('admin', 'instructor'), deleteCourse);

module.exports = courseRoute;