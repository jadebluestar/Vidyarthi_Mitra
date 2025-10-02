import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

const Hostel = () => {
  const [activeTab, setActiveTab] = useState('booking');
  const [currentBooking, setCurrentBooking] = useState(null);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [serviceRequests, setServiceRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHostelData();
  }, []);

  const fetchHostelData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('accessToken');

      // Fetch current booking
      const bookingResponse = await fetch('/api/hostel/my-booking', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const bookingData = await bookingResponse.json();
      if (bookingData.success && bookingData.data && bookingData.data.allocation) {
        setCurrentBooking(bookingData.data.allocation);
      } else {
        setCurrentBooking(null);
      }

      // Fetch available rooms
      const roomsResponse = await fetch('/api/hostel/available-rooms', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const roomsData = await roomsResponse.json();
      if (roomsData.success) {
        setAvailableRooms(roomsData.data.rooms);
      }

      // Fetch student's service requests
      const serviceResponse = await fetch('/api/hostel/service-requests', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const serviceData = await serviceResponse.json();
      if (serviceData.success) {
        setServiceRequests(serviceData.data.requests);
      }
    } catch (error) {
      console.error('Error fetching hostel data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'text-green-600 bg-green-100';
      case 'pending': return 'text-yellow-600 bg-yellow-100';
      case 'available': return 'text-blue-600 bg-blue-100';
      case 'occupied': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const handleBookRoom = async (roomId) => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/hostel/allocations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          roomId: roomId,
          academicYear: new Date().getFullYear().toString(),
          preferences: 'Booked via student portal'
        }),
      });
      const data = await response.json();
      if (data.success) {
        fetchHostelData(); // Refresh both available rooms and current booking
        alert('Room booking request submitted successfully!');
      } else {
        alert(data.message || 'Failed to book room');
      }
    } catch (error) {
      console.error('Error booking room:', error);
      alert('Failed to book room');
    }
  };

  const requestService = async (serviceType, description) => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/hostel/service-requests', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: serviceType,
          description: description,
          priority: 'medium'
        }),
      });
      const data = await response.json();
      if (data.success) {
        // Refresh service requests
        const serviceResponse = await fetch('/api/hostel/service-requests', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const serviceData = await serviceResponse.json();
        if (serviceData.success) {
          setServiceRequests(serviceData.data.requests);
        }
        alert('Service request submitted successfully!');
      } else {
        alert(data.message || 'Failed to request service');
      }
    } catch (error) {
      console.error('Error requesting service:', error);
      alert('Failed to request service');
    }
  };

  const getServiceButtonText = (serviceType) => {
    const existingRequest = serviceRequests.find(req => req.type === serviceType && req.status === 'pending');
    return existingRequest ? 'Requested' : 'Schedule';
  };

  const isServiceRequested = (serviceType) => {
    return serviceRequests.some(req => req.type === serviceType && req.status === 'pending');
  };

  const getRoomTypeColor = (type) => {
    switch (type) {
      case 'single': return 'bg-purple-100 text-purple-800';
      case 'double': return 'bg-blue-100 text-blue-800';
      case 'triple': return 'bg-green-100 text-green-800';
      case 'quad': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="text-center">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Hostel Management
          </h1>
          <p className="text-gray-600">
            Manage your hostel bookings and services
          </p>
        </motion.div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-xl shadow-lg">
        <div className="border-b border-gray-200">
          <div className="flex space-x-8 px-6">
            {[
              { id: 'booking', label: 'My Booking' },
              { id: 'rooms', label: 'Available Rooms' },
              { id: 'services', label: 'Services' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {/* My Booking Tab */}
        {activeTab === 'booking' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {currentBooking ? (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Current Booking
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      Room Details
                    </h3>
                    <div className="text-gray-600 space-y-1">
                      <p>Room Number: {currentBooking.roomId.roomNumber}</p>
                      <p>Block: {currentBooking.roomId.block}</p>
                      <p>Floor: {currentBooking.roomId.floor}</p>
                      <p>Type: {currentBooking.roomId.type}</p>
                      <p>Capacity: {currentBooking.roomId.capacity} students</p>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      Booking Details
                    </h3>
                    <div className="text-gray-600 space-y-1">
                      <p>Monthly Rent: ₹{currentBooking.roomId.rent.toLocaleString()}</p>
                      <p>Security Deposit: ₹{currentBooking.depositPaid.toLocaleString()}</p>
                      <p>Allocated Date: {new Date(currentBooking.allocatedDate).toLocaleDateString()}</p>
                      <div className="flex items-center space-x-2">
                        <span>Status:</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(currentBooking.status)}`}>
                          {currentBooking.status.charAt(0).toUpperCase() + currentBooking.status.slice(1)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                {currentBooking.roomId.amenities && currentBooking.roomId.amenities.length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Amenities</h3>
                    <div className="flex flex-wrap gap-2">
                      {currentBooking.roomId.amenities.map((amenity, index) => (
                        <span key={index} className="bg-blue-100 text-blue-800 px-2 py-1 rounded-md text-sm">
                          {amenity}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <div className="mt-6 flex space-x-4">
                  {/* <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors">
                    Extend Booking
                  </button> */}
                  {/* <button className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-medium transition-colors">
                    Download Receipt
                  </button> */}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-lg p-6 text-center">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  No Current Booking
                </h2>
                <p className="text-gray-600 mb-4">
                  You don't have an active room booking. Check the Available Rooms tab to book a room.
                </p>
                <button
                  onClick={() => setActiveTab('rooms')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  View Available Rooms
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* Available Rooms Tab */}
        {activeTab === 'rooms' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {availableRooms.map((room, index) => (
                    <motion.div
                      key={room._id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="bg-white rounded-xl shadow-lg p-6"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">{room.roomNumber}</h3>
                          <p className="text-gray-600">Block {room.block} • Floor {room.floor}</p>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoomTypeColor(room.type)}`}>
                          {room.type.charAt(0).toUpperCase() + room.type.slice(1)}
                        </span>
                      </div>

                      <div className="mb-4">
                        <div className="text-2xl font-bold text-blue-600">₹{room.rent.toLocaleString()}</div>
                        <div className="text-gray-500">per month</div>
                      </div>

                      <div className="mb-4">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-gray-500">Capacity:</span>
                            <span className="font-medium ml-1">{room.capacity} students</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Available:</span>
                            <span className="font-medium ml-1">{room.capacity - room.currentOccupancy} spots</span>
                          </div>
                        </div>
                      </div>

                      {room.amenities && room.amenities.length > 0 && (
                        <div className="mb-6">
                          <h4 className="font-medium text-gray-900 mb-2">Amenities</h4>
                          <div className="flex flex-wrap gap-2">
                            {room.amenities.slice(0, 3).map((amenity, idx) => (
                              <span key={idx} className="bg-gray-100 text-gray-700 px-2 py-1 rounded-md text-sm">
                                {amenity}
                              </span>
                            ))}
                            {room.amenities.length > 3 && (
                              <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-md text-sm">
                                +{room.amenities.length - 3} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      <button
                        onClick={() => handleBookRoom(room._id)}
                        disabled={currentBooking || room.currentOccupancy >= room.capacity}
                        className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${
                          currentBooking || room.currentOccupancy >= room.capacity
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            : 'bg-blue-600 hover:bg-blue-700 text-white'
                        }`}
                      >
                        {currentBooking ? 'Already Booked' :
                         room.currentOccupancy >= room.capacity ? 'Full' : 'Book Now'}
                      </button>
                    </motion.div>
                  ))}
                </div>

                {availableRooms.length === 0 && (
                  <div className="text-center py-12">
                    <div className="text-gray-500 text-center py-8">No rooms available at the moment</div>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}

        {/* Services Tab */}
        {activeTab === 'services' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  title: 'Maintenance Request',
                  description: 'Report room maintenance issues',
                  icon: '🔧',
                  type: 'maintenance',
                  action: 'Submit Request'
                },
                {
                  title: 'Laundry Service',
                  description: 'Schedule laundry pickup',
                  icon: '👕',
                  type: 'laundry',
                  action: 'Schedule'
                },
                {
                  title: 'Guest Registration',
                  description: 'Register guests for visit',
                  icon: '👥',
                  type: 'guest_registration',
                  action: 'Register'
                },
                {
                  title: 'Internet Support',
                  description: 'Report internet connectivity issues',
                  icon: '🌐',
                  type: 'internet_support',
                  action: 'Report Issue'
                },
                {
                  title: 'Security Services',
                  description: 'Contact security for assistance',
                  icon: '🛡️',
                  type: 'security',
                  action: 'Contact'
                }
              ].map((service, index) => (
                <motion.div
                  key={service.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white rounded-xl shadow-lg p-6"
                >
                  <div className="flex items-center space-x-4 mb-4">
                    <span className="text-2xl">{service.icon}</span>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{service.title}</h3>
                      <p className="text-gray-600">{service.description}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (service.type === 'maintenance') {
                        const issue = prompt('Please describe the maintenance issue:');
                        if (issue) requestService('maintenance', issue);
                      } else if (service.type === 'laundry') {
                        requestService('laundry', 'Laundry service requested');
                      } else if (service.type === 'guest_registration') {
                        const guestDetails = prompt('Please provide guest details (name, relation, contact):');
                        if (guestDetails) requestService('guest_registration', guestDetails);
                      } else if (service.type === 'internet_support') {
                        const issue = prompt('Please describe the internet issue:');
                        if (issue) requestService('internet_support', issue);
                      } else if (service.type === 'security') {
                        const issue = prompt('Please describe the security concern:');
                        if (issue) requestService('security', issue);
                      }
                    }}
                    disabled={isServiceRequested(service.type)}
                    className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${
                      isServiceRequested(service.type)
                        ? 'bg-green-600 text-white cursor-not-allowed'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {getServiceButtonText(service.type)}
                  </button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Hostel;