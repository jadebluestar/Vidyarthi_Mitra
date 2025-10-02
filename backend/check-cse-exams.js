const mongoose = require('mongoose');
require('dotenv').config();

async function checkCSEExams() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const Exam = require('./src/models/Exam');

    console.log('Checking CSE exams...');

    const cseExams = await Exam.find({ department: 'CSE' }, 'name code department semester status');
    console.log(`Found ${cseExams.length} CSE exams:`);
    cseExams.forEach(exam => {
      console.log(`- ${exam.name} (${exam.code}) - Dept: ${exam.department}, Sem: ${exam.semester}, Status: ${exam.status}`);
    });

    console.log('\nAll exams:');
    const allExams = await Exam.find({}, 'name code department semester status');
    allExams.forEach(exam => {
      console.log(`- ${exam.name} (${exam.code}) - Dept: ${exam.department}, Sem: ${exam.semester}, Status: ${exam.status}`);
    });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
  }
}

checkCSEExams();