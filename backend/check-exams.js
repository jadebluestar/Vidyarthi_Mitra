const mongoose = require('mongoose');
require('dotenv').config();

async function checkExams() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const Exam = require('./src/models/Exam');

    console.log('Checking exams in database...');

    const exams = await Exam.find({}, 'name code department semester status');
    console.log(`Found ${exams.length} exams:`);

    exams.forEach((exam, index) => {
      console.log(`${index + 1}. ${exam.name} (${exam.code})`);
      console.log(`   Department: ${exam.department}`);
      console.log(`   Semester: ${exam.semester}`);
      console.log(`   Status: ${exam.status || 'undefined'}`);
      console.log('');
    });

    // Update any exams without status
    const updateResult = await Exam.updateMany(
      { status: { $exists: false } },
      { $set: { status: 'scheduled' } }
    );

    if (updateResult.modifiedCount > 0) {
      console.log(`Updated ${updateResult.modifiedCount} exams with status: 'scheduled'`);
    } else {
      console.log('No exams needed status updates');
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
  }
}

checkExams();