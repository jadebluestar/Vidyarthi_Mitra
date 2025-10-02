const InterviewSchedule = require('../models/InterviewSchedule');
const Application = require('../models/Application');

// Admin: Schedule interview for a job application
exports.scheduleInterview = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { date, time, mode, questions } = req.body;
    // Find application
    const application = await Application.findById(applicationId);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    // Create or update interview schedule
    let interview = await InterviewSchedule.findOne({ applicationId });
    if (interview) {
      interview.date = date;
      interview.time = time;
      interview.mode = mode;
      interview.questions = questions;
      await interview.save();
    } else {
      interview = new InterviewSchedule({
        applicationId,
        studentId: application.userId,
        jobId: application.jobId,
        date,
        time,
        mode,
        questions,
        createdBy: req.user.id
      });
      await interview.save();
    }
    // Update application status and interview details
    application.status = 'interview_scheduled';
    application.interviewDate = new Date(`${date}T${time}`);
    application.interviewMode = mode;
    await application.save();
    // Populate user and job for frontend
    const populatedApp = await Application.findById(applicationId)
      .populate('userId', 'name email studentId profile')
      .populate('jobId', 'title company location');
    res.json({ success: true, message: 'Interview scheduled', data: interview, application: populatedApp });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Student: Get scheduled interviews
exports.getStudentInterviews = async (req, res) => {
  try {
    const studentId = req.user.id;
    const interviews = await InterviewSchedule.find({ studentId })
      .populate('jobId', 'title company location')
      .populate('applicationId')
      .sort({ date: 1, time: 1 });
    res.json({ success: true, data: interviews });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Student: Submit interview answers
exports.submitInterviewAnswers = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const { answers } = req.body;

    console.log('Submit interview answers request:', {
      interviewId,
      userId: req.user.id,
      answersCount: answers?.length,
      answers
    });

    const interview = await InterviewSchedule.findById(interviewId);
    if (!interview) {
      console.log('Interview not found:', interviewId);
      return res.status(404).json({ success: false, message: 'Interview not found' });
    }

    console.log('Found interview:', {
      interviewId: interview._id,
      studentId: interview.studentId,
      status: interview.status,
      questionsCount: interview.questions.length
    });

    // Check if student owns this interview
    if (interview.studentId.toString() !== req.user.id) {
      console.log('Unauthorized: interview studentId', interview.studentId, 'vs user id', req.user.id);
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    // Check if interview is still scheduled
    if (interview.status !== 'scheduled') {
      console.log('Interview already completed:', interview.status);
      return res.status(400).json({ success: false, message: 'Interview already completed' });
    }

    // Validate answers
    if (!answers || !Array.isArray(answers) || answers.length !== interview.questions.length) {
      console.log('Invalid answers format:', {
        answersExists: !!answers,
        isArray: Array.isArray(answers),
        answersLength: answers?.length,
        questionsLength: interview.questions.length
      });
      return res.status(400).json({ success: false, message: 'Invalid answers format' });
    }

    // Save answers
    interview.answers = answers;
    interview.submittedAt = new Date();
    interview.status = 'completed';
    await interview.save();
    console.log('Saved interview answers:', interview.answers);

    // Update application status and save answers
    const application = await Application.findById(interview.applicationId);
    if (application) {
      application.status = 'interview_completed';
      // Save interview answers to application document
      application.interviewAnswers = interview.questions.map((question, index) => ({
        question,
        answer: answers[index]
      }));
      await application.save();
      console.log('Updated application status and saved answers for app:', application._id);
    }

    res.json({ success: true, message: 'Interview answers submitted successfully', data: interview });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
