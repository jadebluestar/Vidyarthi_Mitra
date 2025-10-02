const express = require('express');
const router = express.Router();
const courseController = require('../controllers/courseController');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

// Admin routes
router.get('/', courseController.getCourses);
router.get('/:id', auth, requireRole('admin'), courseController.getCourseById);
router.post('/', courseController.createCourse);
router.put('/:id', auth, requireRole('admin'), courseController.updateCourse);
router.delete('/:id', auth, requireRole('admin'), courseController.deleteCourse);

// Student routes
router.get('/student/available', auth, requireRole('student'), courseController.getAvailableCourses);
router.get('/student/enrolled', auth, requireRole('student'), courseController.getEnrolledCourses);
router.post('/student/enroll', auth, requireRole('student'), courseController.enrollCourse);
router.post('/student/drop', auth, requireRole('student'), courseController.dropCourse);

module.exports = router;