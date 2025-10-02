const mongoose = require('mongoose');
require('dotenv').config();

async function createCSEExam() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const Exam = require('./src/models/Exam');

    console.log('Creating a test exam for CSE department...');

    const testExam = new Exam({
      name: 'Computer Science Mid Term Exam',
      code: 'CSE-MT-001',
      courseId: '507f1f77bcf86cd799439011', // Dummy course ID
      subject: 'Data Structures and Algorithms',
      department: 'CSE',
      semester: 5,
      examType: 'mid_term',
      date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      duration: 120,
      totalMarks: 100,
      passingMarks: 40,
      venue: 'Computer Lab 1',
      instructions: 'Bring your ID card and calculator',
      syllabus: ['Arrays', 'Linked Lists', 'Stacks', 'Queues'],
      createdBy: '507f1f77bcf86cd799439011' // Dummy user ID
    });

    await testExam.save();
    console.log('✅ Created CSE exam:', testExam.name);
    console.log('   Department:', testExam.department);
    console.log('   Semester:', testExam.semester);
    console.log('   Status:', testExam.status);

  } catch (error) {
    console.error('❌ Error creating exam:', error);
  } finally {
    await mongoose.disconnect();
  }
}

createCSEExam();