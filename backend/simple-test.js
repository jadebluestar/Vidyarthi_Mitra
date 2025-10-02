const mongoose = require('mongoose');
require('dotenv').config();

// Simple test to verify MongoDB connection and basic operations
async function testMongoDB() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB successfully!');

    // Test Course model
    const Course = require('./src/models/Course');
    const Enrollment = require('./src/models/Enrollment');

    console.log('Testing Course creation...');
    const testCourse = new Course({
      code: 'TEST101',
      name: 'Test Course',
      department: 'CSE',
      semester: 1,
      credits: 4,
      type: 'core',
      instructor: {
        name: 'Test Instructor',
        email: 'test@university.edu'
      },
      maxCapacity: 50,
      description: 'Test course for MongoDB integration',
      createdBy: '507f1f77bcf86cd799439011' // Dummy ObjectId
    });

    await testCourse.save();
    console.log('✅ Course created successfully:', testCourse._id);

    console.log('Testing Course retrieval...');
    const courses = await Course.find({ department: 'CSE' });
    console.log('✅ Found courses:', courses.length);

    console.log('Testing Enrollment creation...');
    const testEnrollment = new Enrollment({
      studentId: '507f1f77bcf86cd799439011', // Dummy ObjectId
      courseId: testCourse._id,
      semester: 1
    });

    await testEnrollment.save();
    console.log('✅ Enrollment created successfully:', testEnrollment._id);

    console.log('Testing Enrollment retrieval...');
    const enrollments = await Enrollment.find({ courseId: testCourse._id });
    console.log('✅ Found enrollments:', enrollments.length);

    // Clean up test data
    console.log('Cleaning up test data...');
    await Enrollment.deleteMany({ courseId: testCourse._id });
    await Course.deleteMany({ code: 'TEST101' });
    console.log('✅ Test data cleaned up');

    console.log('🎉 All MongoDB integration tests passed!');

  } catch (error) {
    console.error('❌ MongoDB test failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

testMongoDB();