const mongoose = require('mongoose');
const { Schema } = mongoose;

const CourseSchema = new Schema({
  code: {
    type: String,
    required: [true, 'Course code is required'],
    trim: true,
    uppercase: true,
  },
  name: {
    type: String,
    required: [true, 'Course name is required'],
    trim: true,
  },
  department: {
    type: String,
    required: [true, 'Department is required'],
    trim: true,
  },
  semester: {
    type: Number,
    required: [true, 'Semester is required'],
    min: [1, 'Semester must be at least 1'],
    max: [8, 'Semester cannot exceed 8'],
  },
  credits: {
    type: Number,
    required: [true, 'Credits are required'],
    min: [1, 'Credits must be at least 1'],
    max: [6, 'Credits cannot exceed 6'],
  },
  type: {
    type: String,
    required: true,
    enum: ['core', 'elective', 'lab', 'project'],
    default: 'core',
  },
  instructor: {
    name: {
      type: String,
      required: [true, 'Instructor name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Instructor email is required'],
      trim: true,
      lowercase: true,
    },
  },
  maxCapacity: {
    type: Number,
    required: [true, 'Maximum capacity is required'],
    min: [1, 'Capacity must be at least 1'],
  },
  enrolledStudents: {
    type: Number,
    default: 0,
    min: [0, 'Enrolled students cannot be negative'],
  },
  schedule: [{
    day: {
      type: String,
      required: true,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    },
    time: {
      type: String,
      required: true,
      match: [/^\d{2}:\d{2}-\d{2}:\d{2}$/, 'Time must be in format HH:MM-HH:MM'],
    },
    room: {
      type: String,
      required: true,
      trim: true,
    },
  }],
  status: {
    type: String,
    enum: ['active', 'inactive', 'completed', 'upcoming'],
    default: 'active',
  },
  description: {
    type: String,
    trim: true,
  },
  prerequisites: [{
    type: String,
    trim: true,
  }],
  syllabus: [{
    type: String,
    trim: true,
  }],
  createdBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, {
  timestamps: true,
});

CourseSchema.index({ department: 1, semester: 1 });
CourseSchema.index({ code: 1 });
CourseSchema.index({ status: 1 });

module.exports = mongoose.model('Course', CourseSchema);