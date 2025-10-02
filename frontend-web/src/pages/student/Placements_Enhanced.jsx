import { motion } from 'framer-motion';
import {
  ExternalLink,
  X,
  Upload,
  FileText
} from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import toast from 'react-hot-toast';
import { placementAPI, interviewAPI } from '../../services/api';

// Helper function for status color
function getStatusColor(status) {
  switch (status) {
    case 'applied':
      return 'bg-yellow-100 text-yellow-800';
    case 'shortlisted':
      return 'bg-blue-100 text-blue-800';
    case 'selected':
      return 'bg-green-100 text-green-800';
    case 'rejected':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

const StudentPlacements = () => {
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('jobs');
  const [interviewsLoading, setInterviewsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedCompany, setSelectedCompany] = useState('all');
  const [showJobModal, setShowJobModal] = useState(null);
  const [showApplicationModal, setShowApplicationModal] = useState(null);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [showInterviewModal, setShowInterviewModal] = useState(null);
  const [interviewAnswers, setInterviewAnswers] = useState([]);
  const [submittingInterview, setSubmittingInterview] = useState(false);
  const [applyingJobId, setApplyingJobId] = useState(null);
  const [selectedResume, setSelectedResume] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      placementAPI.getJobs(),
      placementAPI.getMyApplications(),
      fetchMyInterviews()
    ])
        .then(([jobsRes, applicationsRes]) => {
          // Correctly extract jobs and applications arrays from backend response
          setJobs(jobsRes.data.data?.jobs || []);
          setApplications(applicationsRes.data.data?.applications || []);
        })
      .catch((err) => {
        console.error('Placement API error:', err);
        toast.error('Failed to load placement data');
      })
      .finally(() => setLoading(false));
  }, []);

  const fetchMyInterviews = async () => {
    try {
      setInterviewsLoading(true);
      const response = await interviewAPI.getMyInterviews();
      setInterviews(response.data.data || []);
    } catch (error) {
      console.error('Error fetching interviews:', error);
      toast.error('Failed to load interview schedule');
    } finally {
      setInterviewsLoading(false);
    }
  };
  // ...existing logic and functions...

  const handleApplyForJob = async (jobId) => {
    if (!selectedResume) {
      toast.error('Please select a resume to upload');
      return;
    }

    try {
      setApplyingJobId(jobId);
      const formData = new FormData();
      formData.append('resume', selectedResume);

      await placementAPI.applyJob(jobId, formData);
      toast.success('Application submitted successfully!');

      // Refresh applications
      const applicationsRes = await placementAPI.getMyApplications();
      setApplications(applicationsRes.data.data?.applications || []);

      // Reset state
      setSelectedResume(null);
      setApplyingJobId(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Error applying for job:', error);
      toast.error(error.response?.data?.message || 'Failed to apply for job');
    } finally {
      setApplyingJobId(null);
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Check file type
      if (!file.type.includes('pdf') && !file.type.includes('word') && !file.type.includes('document')) {
        toast.error('Please select a PDF or Word document');
        return;
      }
      // Check file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size must be less than 5MB');
        return;
      }
      setSelectedResume(file);
    }
  };

  const handleTakeInterview = (interview) => {
    if (interview.status === 'completed') {
      toast.error('This interview has already been completed');
      return;
    }
    setShowInterviewModal(interview);
    // Initialize answers array with empty strings for each question
    setInterviewAnswers(new Array(interview.questions.length).fill(''));
  };

  const handleSubmitInterview = async () => {
    if (!showInterviewModal) return;

    // Check if all questions are answered
    if (interviewAnswers.some(answer => !answer.trim())) {
      toast.error('Please answer all questions');
      return;
    }

    try {
      setSubmittingInterview(true);
      console.log('Submitting interview answers:', {
        interviewId: showInterviewModal._id,
        answers: interviewAnswers,
        questionsCount: showInterviewModal.questions.length,
        answersCount: interviewAnswers.length
      });
      await interviewAPI.submitAnswers(showInterviewModal._id, interviewAnswers);
      toast.success('Interview submitted successfully!');

      // Refresh applications and interviews to show updated status
      const applicationsRes = await placementAPI.getMyApplications();
      setApplications(applicationsRes.data.data?.applications || []);

      const interviewsRes = await interviewAPI.getMyInterviews();
      setInterviews(interviewsRes.data.data || []);

      setShowInterviewModal(null);
      setInterviewAnswers([]);
    } catch (error) {
      console.error('Error submitting interview:', error);
      console.error('Error response:', error.response?.data);
      toast.error(error.response?.data?.message || 'Failed to submit interview');
    } finally {
      setSubmittingInterview(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="text-center">
          <div className="mb-4">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Placement Portal
            </h1>
            <p className="text-gray-600">
              Find job opportunities and track your applications
            </p>
          </div>
          <div className="flex items-center justify-center space-x-4">
            <div className="text-3xl">💼</div>
          </div>
        </div>
      </motion.div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white/80 backdrop-blur-lg rounded-2xl p-6 shadow-lg border border-white/20 mb-8"
      >
        <div className="flex space-x-1">
          {[
            { key: 'jobs', label: 'Jobs' },
            { key: 'applications', label: 'Applications' },
            { key: 'interviews', label: 'Interview Schedule' }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-6 py-3 rounded-xl font-medium transition-colors ${
                activeTab === tab.key
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Jobs Tab */}
      {activeTab === 'jobs' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map((job, index) => (
              <motion.div
                key={job._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-xl shadow-lg border border-gray-100 p-6 hover:shadow-xl transition-shadow"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">{job.title}</h3>
                    <p className="text-gray-600">{job.company}</p>
                  </div>
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                    {job.type}
                  </span>
                </div>
                <div className="space-y-2 text-sm text-gray-500 mb-4">
                  <div className="flex items-center">
                    <span>📍 {job.location}</span>
                  </div>
                  <div className="flex items-center">
                    <span>💰 ₹{job.salary?.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center">
                    <span>📅 {new Date(job.deadline).toLocaleDateString()}</span>
                  </div>
                </div>
                <p className="text-gray-700 mb-4 line-clamp-3">{job.description}</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowJobModal(job)}
                    className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    View Details
                  </button>
                  {applications.some(app => app.jobId?._id === job._id) ? (
                    <button
                      disabled
                      className="flex-1 bg-gray-400 text-white py-2 px-4 rounded-lg cursor-not-allowed"
                    >
                      Applied
                    </button>
                  ) : (
                    <button
                      onClick={() => setShowApplicationModal(job)}
                      className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Apply Now
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Applications Tab */}
      {activeTab === 'applications' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-6"
        >
          <div className="space-y-4">
            {applications.map((application, index) => (
              <motion.div
                key={application._id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 * index }}
                className="bg-white rounded-xl shadow-lg border border-gray-100 p-6"
              >
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{application.jobId?.title || 'Job Title'}</h3>
                  <div className="flex items-center mt-2">
                    <span className={`ml-2 px-2 py-1 text-xs rounded-full ${getStatusColor(application.status)}`}>
                      {application.status.replace('-', ' ')}
                    </span>
                  </div>
                  <p className="text-gray-600">{application.jobId?.company || 'Company'}</p>
                  <div className="flex gap-4 mt-2 text-sm text-gray-500">
                    <div>
                      <span className="font-medium">Applied Date:</span>
                      <span className="ml-1">{new Date(application.appliedAt).toLocaleDateString()}</span>
                    </div>
                    <div>
                      <span className="font-medium">Status:</span>
                      <span className={`ml-1 px-2 py-1 rounded-full text-xs ${
                        application.status === 'selected' ? 'bg-green-100 text-green-800' :
                        application.status === 'rejected' ? 'bg-red-100 text-red-800' :
                        application.status === 'interview_scheduled' ? 'bg-blue-100 text-blue-800' :
                        application.status === 'interview_completed' ? 'bg-purple-100 text-purple-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {application.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Interview Schedule Tab */}
      {activeTab === 'interviews' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-6"
        >
          {interviewsLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : interviews.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📅</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Interviews Scheduled</h3>
              <p className="text-gray-600">You don't have any scheduled interviews yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {interviews.map((interview, index) => (
                <motion.div
                  key={interview._id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white rounded-xl shadow-lg border border-gray-100 p-6"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-1">
                        {interview.jobId?.title || 'Job Interview'}
                      </h3>
                      <p className="text-gray-600 mb-2">{interview.jobId?.company || 'Company'}</p>
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <span className="flex items-center">
                          📅 {new Date(interview.date).toLocaleDateString()}
                        </span>
                        <span className="flex items-center">
                          🕐 {interview.time}
                        </span>
                        <span className="flex items-center">
                          📍 {interview.mode}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        interview.status === 'completed'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {interview.status === 'completed' ? 'Completed' : 'Scheduled'}
                      </span>
                    </div>
                  </div>

                  {interview.questions && interview.questions.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-600">
                        {interview.questions.length} question{interview.questions.length !== 1 ? 's' : ''} prepared
                      </p>
                    </div>
                  )}

                  {interview.meetingLink && (
                    <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-800">
                        <strong>Meeting Link:</strong>{' '}
                        <a
                          href={interview.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          Join Meeting
                        </a>
                      </p>
                    </div>
                  )}

                  {interview.instructions && (
                    <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-700">
                        <strong>Instructions:</strong> {interview.instructions}
                      </p>
                    </div>
                  )}

                  <div className="flex justify-end">
                    {interview.status === 'scheduled' ? (
                      <button
                        onClick={() => handleTakeInterview(interview)}
                        className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                      >
                        Take Interview
                      </button>
                    ) : (
                      <div className="flex items-center text-green-600">
                        <span className="mr-2">✅</span>
                        <span className="text-sm font-medium">Interview Completed</span>
                        {interview.submittedAt && (
                          <span className="text-xs text-gray-500 ml-2">
                            ({new Date(interview.submittedAt).toLocaleDateString()})
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Job Details Modal */}
      {showJobModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">{showJobModal.title}</h2>
                  <p className="text-gray-600 mt-1">{showJobModal.company}</p>
                </div>
                <button
                  onClick={() => setShowJobModal(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center text-gray-600">
                  <span className="font-medium">📍 Location:</span>
                  <span className="ml-2">{showJobModal.location}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <span className="font-medium">💰 Salary:</span>
                  <span className="ml-2">₹{showJobModal.salary?.toLocaleString()}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <span className="font-medium">📅 Deadline:</span>
                  <span className="ml-2">{new Date(showJobModal.deadline).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <span className="font-medium">🏷️ Type:</span>
                  <span className="ml-2">{showJobModal.type}</span>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Job Description</h3>
                <p className="text-gray-700 whitespace-pre-line">{showJobModal.description}</p>
              </div>
              {showJobModal.requirements && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Requirements</h3>
                  <p className="text-gray-700 whitespace-pre-line">{showJobModal.requirements}</p>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-gray-200 flex gap-3">
              {applications.some(app => app.jobId?._id === showJobModal._id) ? (
                <button
                  disabled
                  className="flex-1 bg-gray-400 text-white py-3 px-4 rounded-lg cursor-not-allowed"
                >
                  Already Applied
                </button>
              ) : (
                <button
                  onClick={() => {
                    setShowJobModal(null);
                    setShowApplicationModal(showJobModal);
                  }}
                  className="flex-1 bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 transition-colors"
                >
                  Apply Now
                </button>
              )}
              <button
                onClick={() => setShowJobModal(null)}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Application Modal */}
      {showApplicationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl max-w-md w-full"
          >
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Apply for Job</h2>
                  <p className="text-gray-600 mt-1">{showApplicationModal.title} at {showApplicationModal.company}</p>
                </div>
                <button
                  onClick={() => setShowApplicationModal(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload Resume *
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <div className="text-center">
                    {selectedResume ? (
                      <div className="flex items-center justify-center space-x-2">
                        <FileText className="w-8 h-8 text-green-600" />
                        <span className="text-sm text-gray-700">{selectedResume.name}</span>
                      </div>
                    ) : (
                      <div>
                        <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-600 mb-2">Click to upload or drag and drop</p>
                        <p className="text-xs text-gray-500">PDF, DOC, DOCX (max 5MB)</p>
                      </div>
                    )}
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      {selectedResume ? 'Change File' : 'Select File'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 flex gap-3">
              <button
                onClick={() => handleApplyForJob(showApplicationModal._id)}
                disabled={!selectedResume || applyingJobId === showApplicationModal._id}
                className="flex-1 bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {applyingJobId === showApplicationModal._id ? 'Submitting...' : 'Submit Application'}
              </button>
              <button
                onClick={() => setShowApplicationModal(null)}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Take Interview Modal */}
      {showInterviewModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Interview Questions</h2>
                  <p className="text-gray-600 mt-1">Please answer all questions below</p>
                </div>
                <button
                  onClick={() => setShowInterviewModal(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-6">
              {showInterviewModal.questions.map((question, index) => (
                <div key={index} className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Question {index + 1}: {question}
                  </label>
                  <textarea
                    value={interviewAnswers[index] || ''}
                    onChange={(e) => {
                      const newAnswers = [...interviewAnswers];
                      newAnswers[index] = e.target.value;
                      setInterviewAnswers(newAnswers);
                    }}
                    placeholder="Enter your answer here..."
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-vertical"
                    required
                  />
                </div>
              ))}
            </div>
            <div className="p-6 border-t border-gray-200 flex gap-3">
              <button
                onClick={handleSubmitInterview}
                disabled={submittingInterview || interviewAnswers.some(answer => !answer.trim())}
                className="flex-1 bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {submittingInterview ? 'Submitting...' : 'Submit Interview'}
              </button>
              <button
                onClick={() => setShowInterviewModal(null)}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

export default StudentPlacements;