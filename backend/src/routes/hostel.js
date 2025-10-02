const express = require('express');
const {
    createChangeRequest,
    createRoom,
    createServiceRequest,
    deleteRoom,
    getAllocations,
    getHostelRooms,
    getHostelStats,
    getMyRoom,
    getRoomById,
    getServiceRequests,
    requestAllocation,
    updateAllocationStatus,
    updateRoom,
    updateServiceRequest,
} = require('../controllers/hostelController');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

const router = express.Router();

// Get all rooms
router.get('/rooms', auth, getHostelRooms);

// Get available rooms (alias for students)
router.get('/available-rooms', auth, (req, res) => {
  req.query.availability = 'available';
  return getHostelRooms(req, res);
});

// Get hostel statistics
router.get('/stats', auth, getHostelStats);

// Get my allocated room (Student)
router.get('/my-room', auth, getMyRoom);

// Get my booking (alias for students)
router.get('/my-booking', auth, getMyRoom);

// Get room by ID
router.get('/rooms/:id', auth, getRoomById);

// Create room (Admin only)
router.post('/rooms', auth, requireRole('admin'), createRoom);

// Update room (Admin only)
router.put('/rooms/:id', auth, requireRole('admin'), updateRoom);

// Delete room (Admin only)
router.delete('/rooms/:id', auth, requireRole('admin'), deleteRoom);

// Get allocations
router.get('/allocations', auth, getAllocations);

// Request allocation
router.post('/allocations', auth, requestAllocation);

// Request room change
router.post('/change-request', auth, createChangeRequest);

// Update allocation status (Admin only)
router.put('/allocations/:id', auth, requireRole('admin'), updateAllocationStatus);

// Get service requests
router.get('/service-requests', auth, getServiceRequests);

// Get my maintenance requests (alias for students)
router.get('/my-maintenance', auth, getServiceRequests);

// Create service request
router.post('/service-requests', auth, createServiceRequest);

// Create maintenance request (alias for students)
router.post('/maintenance', auth, createServiceRequest);

// Update service request (Admin only)
router.put('/service-requests/:id', auth, requireRole('admin'), updateServiceRequest);

module.exports = router;
