import { motion } from 'framer-motion';
import {
    AlertTriangle,
    Award,
    BookOpen,
    Calendar as CalendarIcon,
    CheckCircle,
    Clock,
    Clock as ClockIcon,
    Download,
    FileText,
    GraduationCap,
    MapPin,
    Search,
    Target,
    Upload,
    XCircle
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';

const DEFAULT_SEMESTER = 6;
const DEFAULT_CREDITS = 4;
const DEFAULT_GRADE_POINT = 10;
const DEFAULT_MAX_MARKS = 100;
const DEFAULT_DURATION = 180;

const Academics = () => {
  const { user, updateUser } = useAuth();
  const [examSchedule, setExamSchedule] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('enrollment');
  const [searchTerm, setSearchTerm] = useState('');

  // Course enrollment functions
  const enrollInCourse = async (courseId) => {
    try {
      const response = await fetch('http://localhost:5000/api/courses/student/enroll', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ courseId }),
      });

      if (response.ok) {
        toast.success('Successfully enrolled in course!');
        fetchAcademicData(); // Refresh data
      } else {
        const error = await response.json();
        toast.error(error.message || 'Failed to enroll in course');
      }
    } catch (error) {
      toast.error('Failed to enroll in course');
    }
  };

  const dropCourse = async (courseId) => {
    if (!window.confirm('Are you sure you want to drop this course?')) return;

    try {
      const response = await fetch('http://localhost:5000/api/courses/student/drop', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ courseId }),
      });

      if (response.ok) {
        toast.success('Successfully dropped course!');
        fetchAcademicData(); // Refresh data
      } else {
        const error = await response.json();
        toast.error(error.message || 'Failed to drop course');
      }
    } catch (error) {
      toast.error('Failed to drop course');
    }
  };

  const fetchUserProfile = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        return;
      }
      const response = await fetch('http://localhost:5000/api/users/profile', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (response.ok) {
        const userData = await response.json();
        if (userData.user && userData.user.profile) {
          await updateUser(userData.user);
        }
      }
    } catch (error) {
      // ignore
    }
  };

  useEffect(() => {
    fetchAcademicData();
    fetchUserProfile();
    // eslint-disable-next-line
  }, []);

  const fetchAcademicData = async () => {
    try {
      setLoading(true);

      // Fetch available courses
      const availableResponse = await fetch('http://localhost:5000/api/courses/student/available', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json',
        },
      });

      if (availableResponse.ok) {
        const availableData = await availableResponse.json();
        setAvailableCourses(availableData.data.courses);
      }

      // Fetch enrolled courses
      const enrolledResponse = await fetch('http://localhost:5000/api/courses/student/enrolled', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json',
        },
      });

      if (enrolledResponse.ok) {
        const enrolledData = await enrolledResponse.json();
        setEnrolledCourses(enrolledData.data.courses);
      }

      // Fetch exam timetable
      const examResponse = await fetch('http://localhost:5000/api/exams/timetable', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json',
        },
      });

      if (examResponse.ok) {
        const examData = await examResponse.json();
        setExamSchedule(examData.data.exams);
      }

    } catch (error) {
      toast.error('Failed to load academic data');
    } finally {
      setLoading(false);
    }
  };


  const getStatusColor = (status) => {
    switch (status) {
      case 'enrolled':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'dropped':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'completed':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'enrolled':
        return <CheckCircle className="w-4 h-4 text-green-500 inline mr-1" />;
      case 'dropped':
        return <XCircle className="w-4 h-4 text-red-500 inline mr-1" />;
      case 'completed':
        return <Award className="w-4 h-4 text-blue-500 inline mr-1" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400 inline mr-1" />;
    }
  };

  const filteredAvailableCourses = availableCourses.filter(course =>
    course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    course.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    course.instructor.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredEnrolledCourses = enrolledCourses.filter(course =>
    course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    course.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    course.instructor.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <span className="text-gray-500">Loading...</span>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-2xl font-bold mb-1 flex items-center gap-2">
          <GraduationCap className="w-6 h-6 text-indigo-500" />
          Academic Management
        </h1>
        <div className="text-gray-500">Manage course enrollment and view exam timetable</div>
      </motion.div>


      {/* Tabs */}
      <div className="flex gap-4 border-b mb-6">
        <button
          onClick={() => setActiveTab('enrollment')}
          className={`py-2 px-1 border-b-2 font-medium text-sm ${
            activeTab === 'enrollment'
              ? 'border-indigo-500 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
        >
          Course Enrollment
        </button>
        <button
          onClick={() => setActiveTab('exams')}
          className={`py-2 px-1 border-b-2 font-medium text-sm ${
            activeTab === 'exams'
              ? 'border-indigo-500 text-indigo-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
        >
          Exam Timetable
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'enrollment' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Search Bar */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search courses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          {/* Enrolled Courses */}
          <div>
            <div className="font-semibold mb-4">My Enrolled Courses ({enrolledCourses.length})</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              {filteredEnrolledCourses.map((course, index) => (
                <motion.div
                  key={course._id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 * index }}
                  className="bg-white rounded-xl shadow-lg border border-gray-100 p-6"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold">{course.code} - {course.name}</span>
                    <span className={`px-2 py-1 rounded text-xs font-semibold border ${getStatusColor('enrolled')}`}>
                      {getStatusIcon('enrolled')}
                      Enrolled
                    </span>
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    Instructor: {course.instructor.name}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    Credits: {course.credits} | Type: {course.type}
                  </div>
                  <div className="text-sm text-gray-600 mb-4">
                    Schedule: {course.schedule.map(s => `${s.day} ${s.time}`).join(', ')}
                  </div>
                  <button
                    onClick={() => dropCourse(course._id)}
                    className="w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                  >
                    Drop Course
                  </button>
                </motion.div>
              ))}
              {filteredEnrolledCourses.length === 0 && (
                <div className="text-center text-gray-500 py-8 col-span-2">
                  <div className="font-semibold mb-1">No enrolled courses</div>
                  <div className="text-sm">Enroll in courses from the available courses section below.</div>
                </div>
              )}
            </div>
          </div>

          {/* Available Courses */}
          <div>
            <div className="font-semibold mb-4">Available Courses ({availableCourses.length})</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredAvailableCourses.map((course, index) => (
                <motion.div
                  key={course._id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 * index }}
                  className="bg-white rounded-xl shadow-lg border border-gray-100 p-6"
                >
                  <div className="font-semibold mb-2">{course.code} - {course.name}</div>
                  <div className="text-sm text-gray-600 mb-2">
                    Instructor: {course.instructor.name}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    Credits: {course.credits} | Type: {course.type}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    Capacity: {course.enrolledStudents}/{course.maxCapacity}
                  </div>
                  <div className="text-sm text-gray-600 mb-4">
                    Schedule: {course.schedule.map(s => `${s.day} ${s.time}`).join(', ')}
                  </div>
                  <button
                    onClick={() => enrollInCourse(course._id)}
                    disabled={course.enrolledStudents >= course.maxCapacity}
                    className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    {course.enrolledStudents >= course.maxCapacity ? 'Course Full' : 'Enroll'}
                  </button>
                </motion.div>
              ))}
              {filteredAvailableCourses.length === 0 && (
                <div className="text-center text-gray-500 py-8 col-span-2">
                  <div className="font-semibold mb-1">No available courses</div>
                  <div className="text-sm">All courses for your semester are either full or you are already enrolled.</div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === 'exams' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="font-semibold mb-2">Upcoming Exams</div>
          <div className="mb-2 text-sm text-gray-500">{examSchedule.length} exams scheduled</div>
          {examSchedule.map((exam, index) => (
            <motion.div
              key={exam._id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 * index }}
              className="bg-white rounded-xl shadow-lg border border-gray-100 p-6"
            >
              <div className="flex items-center gap-3 mb-2">
                <BookOpen className="w-5 h-5 text-indigo-500" />
                <span className="font-semibold">{exam.subject}</span>
                <span className="text-xs text-gray-500">{exam.code}</span>
                <span className="ml-auto px-2 py-1 rounded text-xs font-semibold border bg-indigo-50 text-indigo-700 border-indigo-200">
                  {exam.examType.replace('_', ' ')}
                </span>
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-gray-700 mb-2">
                <span>
                  <CalendarIcon className="inline w-4 h-4 mr-1" />
                  {new Date(exam.date).toLocaleDateString()}
                </span>
                <span>
                  <ClockIcon className="inline w-4 h-4 mr-1" />
                  Duration: {exam.duration} mins
                </span>
                {exam.venue && (
                  <span>
                    <MapPin className="inline w-4 h-4 mr-1" />
                    {exam.venue}
                  </span>
                )}
              </div>
              {exam.instructions && (
                <div className="text-xs text-gray-500 mb-1">
                  <span className="font-semibold">Instructions:</span> {exam.instructions}
                </div>
              )}
              {exam.syllabus && exam.syllabus.length > 0 && (
                <div className="text-xs text-gray-500">
                  <span className="font-semibold">Syllabus Topics:</span>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {exam.syllabus.map((topic, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded-full"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
          {examSchedule.length === 0 && (
            <div className="text-center text-gray-500 mt-8">
              <div className="font-semibold mb-1">No exams scheduled</div>
            </div>
          )}
        </motion.div>
      )}


    </div>
  );
};


export default Academics;