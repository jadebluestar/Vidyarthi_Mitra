const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Admin routes

// Get all courses
exports.getCourses = async (req, res) => {
  try {
    const { page = 1, limit = 10, department, semester, status } = req.query;

    const query = {};
    if (department) query.department = department;
    if (semester) query.semester = parseInt(semester);
    if (status) query.status = status;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: '-createdAt'
    };

    const courses = await Course.find(query)
      .sort(options.sort)
      .limit(options.limit)
      .skip((options.page - 1) * options.limit);

    const total = await Course.countDocuments(query);

    res.json({
      success: true,
      data: {
        courses,
        pagination: {
          current: options.page,
          pages: Math.ceil(total / options.limit),
          total,
          limit: options.limit
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch courses',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

// Get course by ID
exports.getCourseById = async (req, res) => {
  try {
    const { id } = req.params;

    const course = await Course.findById(id);

    if (!course) {
      res.status(404).json({
        success: false,
        message: 'Course not found'
      });
      return;
    }

    res.json({
      success: true,
      data: { course }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch course',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

// Create new course
exports.createCourse = async (req, res) => {
  try {
    const course = new Course({
      ...req.body,
      createdBy: req.user?.id || '507f1f77bcf86cd799439011' // Dummy ObjectId if no user
    });
    await course.save();

    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      data: { course }
    });
  } catch (error) {
    if (error.code === 11000) {
      res.status(400).json({
        success: false,
        message: 'Course code already exists'
      });
      return;
    }
    res.status(500).json({
      success: false,
      message: 'Failed to create course',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

// Update course
exports.updateCourse = async (req, res) => {
  try {
    const { id } = req.params;

    const course = await Course.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });

    if (!course) {
      res.status(404).json({
        success: false,
        message: 'Course not found'
      });
      return;
    }

    res.json({
      success: true,
      message: 'Course updated successfully',
      data: { course }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update course',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

// Delete course
exports.deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;

    const course = await Course.findByIdAndDelete(id);

    if (!course) {
      res.status(404).json({
        success: false,
        message: 'Course not found'
      });
      return;
    }

    // Remove all enrollments for this course
    await Enrollment.deleteMany({ courseId: id });

    res.json({
      success: true,
      message: 'Course deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete course',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

// Student routes

// Get available courses for enrollment
exports.getAvailableCourses = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found'
      });
      return;
    }

    const semester = user.profile?.semester;
    if (!semester) {
      res.status(400).json({
        success: false,
        message: 'Student semester not set'
      });
      return;
    }

    // Get enrolled course IDs
    const enrollments = await Enrollment.find({
      studentId: userId,
      status: { $in: ['enrolled', 'completed'] }
    }).select('courseId');

    const enrolledCourseIds = enrollments.map(e => e.courseId);

    // Get available courses
    const courses = await Course.find({
      semester,
      status: 'active',
      _id: { $nin: enrolledCourseIds }
    }).sort('code');

    res.json({
      success: true,
      data: { courses }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch available courses',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

// Get enrolled courses
exports.getEnrolledCourses = async (req, res) => {
  try {
    const userId = req.user.id;

    const enrollments = await Enrollment.find({
      studentId: userId,
      status: 'enrolled'
    }).populate('courseId');

    const courses = enrollments.map(e => e.courseId);

    res.json({
      success: true,
      data: { courses }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch enrolled courses',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

// Enroll in course
exports.enrollCourse = async (req, res) => {
  try {
    const { courseId } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found'
      });
      return;
    }

    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404).json({
        success: false,
        message: 'Course not found'
      });
      return;
    }

    if (course.status !== 'active') {
      res.status(400).json({
        success: false,
        message: 'Course is not available for enrollment'
      });
      return;
    }

    if (course.enrolledStudents >= course.maxCapacity) {
      res.status(400).json({
        success: false,
        message: 'Course is full'
      });
      return;
    }

    // Check if already enrolled (active enrollment)
    const existingEnrollment = await Enrollment.findOne({
      studentId: userId,
      courseId,
      status: { $in: ['enrolled', 'completed'] }
    });

    if (existingEnrollment) {
      res.status(400).json({
        success: false,
        message: 'Already enrolled in this course'
      });
      return;
    }

    // Create enrollment
    const enrollment = new Enrollment({
      studentId: userId,
      courseId,
      semester: course.semester
    });

    await enrollment.save();

    // Update course enrolled count
    await Course.findByIdAndUpdate(courseId, {
      $inc: { enrolledStudents: 1 }
    });

    // Create notification for admin about course enrollment
    try {
      const adminUsers = await User.find({ role: 'admin' });
      for (const admin of adminUsers) {
        await Notification.createNotification(
          admin._id,
          'Course Enrollment',
          `Student ${user.name} (${user.studentId}) has enrolled in course "${course.name}" (${course.code})`,
          'academic',
          'low',
          { enrollmentId: enrollment._id, courseId: course._id, studentId: user._id }
        );
      }
    } catch (notificationError) {
      console.error('Failed to create course enrollment notification:', notificationError);
      // Don't fail the enrollment if notification fails
    }

    res.json({
      success: true,
      message: 'Successfully enrolled in course',
      data: { enrollment }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to enroll in course',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

// Drop course
exports.dropCourse = async (req, res) => {
  try {
    const { courseId } = req.body;
    const userId = req.user.id;

    const enrollment = await Enrollment.findOne({
      studentId: userId,
      courseId,
      status: 'enrolled'
    });

    if (!enrollment) {
      res.status(404).json({
        success: false,
        message: 'Enrollment not found'
      });
      return;
    }

    // Update enrollment status
    enrollment.status = 'dropped';
    enrollment.droppedAt = new Date();
    await enrollment.save();

    // Update course enrolled count
    await Course.findByIdAndUpdate(courseId, {
      $inc: { enrolledStudents: -1 }
    });

    res.json({
      success: true,
      message: 'Successfully dropped course'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to drop course',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};