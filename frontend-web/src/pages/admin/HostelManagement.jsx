import { Bed, Edit, Home, MapPin, Plus, Search, Settings, Trash2, Users, Wrench } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const AdminHostelManagement = () => {
  const [rooms, setRooms] = useState([
    // TEMPORARY TEST DATA
    {
      _id: 'test1',
      roomNumber: '101',
      block: 'A',
      floor: 1,
      type: 'single',
      capacity: 1,
      currentOccupancy: 0,
      amenities: ['AC', 'WiFi', 'Study Table'],
      rent: 15000,
      maintenanceStatus: 'good',
      description: 'Test room from API'
    },
    {
      _id: 'test2',
      roomNumber: '102',
      block: 'B',
      floor: 1,
      type: 'double',
      capacity: 2,
      currentOccupancy: 1,
      amenities: ['WiFi', 'Study Table'],
      rent: 12000,
      maintenanceStatus: 'good',
      description: 'Another test room'
    }
  ]);
  const [maintenanceRequests, setMaintenanceRequests] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [stats, setStats] = useState({
    totalRooms: 2,
    occupiedRooms: 1,
    availableRooms: 1,
    maintenanceRooms: 0,
    pendingRequests: 0,
    totalStudents: 1,
    occupancyRate: 50,
    revenue: 27000
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('rooms');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBlock, setFilterBlock] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showAddRoom, setShowAddRoom] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [roomForm, setRoomForm] = useState({
    roomNumber: '',
    block: '',
    floor: '',
    type: 'single',
    capacity: 1,
    amenities: [],
    rent: '',
    deposit: '',
    description: ''
  });

  useEffect(() => {
    fetchHostelData();
  }, []);

  const fetchHostelData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('accessToken');

      if (!token) {
        return;
      }

      // Fetch rooms
      const roomsResponse = await fetch('http://localhost:5000/api/hostel/rooms', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (roomsResponse.ok) {
        const roomsData = await roomsResponse.json();
        if (roomsData.data?.rooms) {
          setRooms(roomsData.data.rooms);
        }
      }

      // Fetch allocations
      const allocationsResponse = await fetch('http://localhost:5000/api/hostel/allocations', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (allocationsResponse.ok) {
        const allocationsData = await allocationsResponse.json();
        setAllocations(allocationsData.data.allocations || []);
      }

      // Fetch maintenance requests
      const maintenanceResponse = await fetch('http://localhost:5000/api/hostel/service-requests', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (maintenanceResponse.ok) {
        const maintenanceData = await maintenanceResponse.json();
        setMaintenanceRequests(maintenanceData.data.requests);
      }

      // Fetch stats
      const statsResponse = await fetch('http://localhost:5000/api/hostel/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats(statsData.data);
      }

    } catch (error) {
      console.error('Error fetching hostel data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateMaintenanceStatus = async (requestId, status, assignedTo) => {
    try {
      setMaintenanceRequests(prev =>
        prev.map(request =>
          request._id === requestId
            ? {
                ...request,
                status,
                assignedTo,
                completedAt: status === 'completed' ? new Date().toISOString() : request.completedAt
              }
            : request
        )
      );
    } catch (error) {
      console.error('Error updating maintenance status:', error);
    }
  };

  const updateRoomStatus = async (roomId, status) => {
    try {
      setRooms(prev =>
        prev.map(room =>
          room._id === roomId ? { ...room, status } : room
        )
      );
    } catch (error) {
      console.error('Error updating room status:', error);
    }
  };

  const updateAllocationStatus = async (allocationId, status, additionalData = {}) => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`http://localhost:5000/api/hostel/allocations/${allocationId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status, ...additionalData }),
      });

      if (response.ok) {
        const data = await response.json();
        alert(`Allocation ${status} successfully!`);

        // Update the allocation in the local state
        setAllocations(prev =>
          prev.map(allocation =>
            allocation._id === allocationId
              ? { ...allocation, ...data.data.allocation }
              : allocation
          )
        );

        // If cancelling, we need to free up the room
        if (status === 'cancelled') {
          // Refresh data to update room occupancy
          fetchHostelData();
        }
      } else {
        const error = await response.json();
        alert(error.message || 'Failed to update allocation');
      }
    } catch (error) {
      console.error('Error updating allocation status:', error);
      alert('Failed to update allocation status');
    }
  };

  const viewAllocationDetails = (allocation) => {
    const details = `
Student: ${allocation.userId?.name || 'Unknown'} (${allocation.userId?.studentId || 'N/A'})
Email: ${allocation.userId?.email || 'N/A'}

Room: ${allocation.roomId?.roomNumber || 'N/A'}
Block: ${allocation.roomId?.block || 'N/A'}
Floor: ${allocation.roomId?.floor || 'N/A'}
Type: ${allocation.roomId?.type || 'N/A'}

Deposit Paid: ₹${allocation.depositPaid?.toLocaleString() || '0'}
Status: ${allocation.status || 'Unknown'}
Allocated Date: ${allocation.allocatedDate ? new Date(allocation.allocatedDate).toLocaleString() : 'N/A'}
Notes: ${allocation.notes || 'None'}
    `;
    alert(details);
  };

  const deleteRoom = async (roomId) => {
    if (!window.confirm('Are you sure you want to delete this room? This action cannot be undone.')) return;

    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`http://localhost:5000/api/hostel/rooms/${roomId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        alert('Room deleted successfully!');
        fetchHostelData();
      } else {
        const error = await response.json();
        alert(error.message || 'Failed to delete room');
      }
    } catch (error) {
      console.error('Error deleting room:', error);
      alert('Failed to delete room');
    }
  };

  const updateRoom = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`http://localhost:5000/api/hostel/rooms/${editingRoom._id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...roomForm,
          floor: parseInt(roomForm.floor),
          capacity: parseInt(roomForm.capacity),
          rent: parseInt(roomForm.rent),
          deposit: parseInt(roomForm.deposit),
          amenities: roomForm.amenities.filter(a => a.trim() !== '')
        }),
      });

      if (response.ok) {
        alert('Room updated successfully!');
        fetchHostelData();
        setEditingRoom(null);
        setRoomForm({
          roomNumber: '',
          block: '',
          floor: '',
          type: 'single',
          capacity: 1,
          amenities: [],
          rent: '',
          deposit: '',
          description: ''
        });
      } else {
        const error = await response.json();
        alert(error.message || 'Failed to update room');
      }
    } catch (error) {
      console.error('Error updating room:', error);
      alert('Failed to update room');
    }
  };

  const createRoom = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('http://localhost:5000/api/hostel/rooms', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...roomForm,
          floor: parseInt(roomForm.floor),
          capacity: parseInt(roomForm.capacity),
          rent: parseInt(roomForm.rent),
          deposit: parseInt(roomForm.deposit),
          amenities: roomForm.amenities.filter(a => a.trim() !== '')
        }),
      });

      if (response.ok) {
        alert('Room created successfully!');
        fetchHostelData();
        setShowAddRoom(false);
        setRoomForm({
          roomNumber: '',
          block: '',
          floor: '',
          type: 'single',
          capacity: 1,
          amenities: [],
          rent: '',
          deposit: '',
          description: ''
        });
      } else {
        const error = await response.json();
        alert(error.message || 'Failed to create room');
      }
    } catch (error) {
      console.error('Error creating room:', error);
      alert('Failed to create room');
    }
  };

  const filteredRooms = rooms.filter(room => {
    const matchesSearch =
      room.roomNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      room.block.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBlock = filterBlock === 'all' || room.block === filterBlock;
    const status = room.maintenanceStatus === 'good' && room.currentOccupancy < room.capacity ? 'available' :
                   room.maintenanceStatus === 'good' ? 'occupied' : 'maintenance';
    const matchesStatus = filterStatus === 'all' || status === filterStatus;
    return matchesSearch && matchesBlock && matchesStatus;
  });


  const getStatusColor = (status) => {
    const colors = {
      available: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
      occupied: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
      maintenance: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
      reserved: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
      pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
      assigned: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
      'in-progress': 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
      completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
      cancelled: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300'
    };
    return colors[status] || colors.available;
  };

  const getPriorityColor = (priority) => {
    const colors = {
      low: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
      medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
      high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
      urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
    };
    return colors[priority] || colors.low;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <span className="text-gray-500">Loading...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-1 flex items-center gap-2">
          <Bed className="w-6 h-6 text-blue-500" />
          Hostel Management
        </h1>
        <div className="text-gray-500">Manage hostel rooms, allocations, and maintenance requests</div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
          <div className="text-xs text-gray-500 mb-1">Total Rooms</div>
          <div className="text-2xl font-bold">{stats.totalRooms}</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
          <div className="text-xs text-gray-500 mb-1">Occupancy Rate</div>
          <div className="text-2xl font-bold">{stats.occupancyRate}%</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
          <div className="text-xs text-gray-500 mb-1">Pending Requests</div>
          <div className="text-2xl font-bold">{stats.pendingRequests}</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
          <div className="text-xs text-gray-500 mb-1">Monthly Revenue</div>
          <div className="text-2xl font-bold">₹{stats.revenue.toLocaleString()}</div>
        </motion.div>
      </div>

      {/* Tabs */}
      <div className="flex border-b mb-6 gap-4">
        <button
          onClick={() => setActiveTab('rooms')}
          className={`py-4 px-1 border-b-2 font-medium text-sm ${
            activeTab === 'rooms'
              ? 'border-blue-500 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
          }`}
        >
          Room Management ({rooms.length})
        </button>
        <button
          onClick={() => setActiveTab('maintenance')}
          className={`py-4 px-1 border-b-2 font-medium text-sm ${
            activeTab === 'maintenance'
              ? 'border-blue-500 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
          }`}
        >
          Maintenance Requests ({maintenanceRequests.length})
        </button>
        <button
          onClick={() => setActiveTab('allocations')}
          className={`py-4 px-1 border-b-2 font-medium text-sm ${
            activeTab === 'allocations'
              ? 'border-blue-500 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
          }`}
        >
          Room Allocations ({allocations.length})
        </button>
      </div>

      {/* Rooms Tab */}
      {activeTab === 'rooms' && (
        <div>
          {/* Controls */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search rooms, blocks, or occupants..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              value={filterBlock}
              onChange={(e) => setFilterBlock(e.target.value)}
            >
              <option value="all">All Blocks</option>
              <option value="A">Block A</option>
              <option value="B">Block B</option>
              <option value="C">Block C</option>
              <option value="D">Block D</option>
            </select>
            <select
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="maintenance">Maintenance</option>
              <option value="reserved">Reserved</option>
            </select>
            <button
              onClick={() => setShowAddRoom(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              <Plus className="w-4 h-4" />
              Add Room
            </button>
          </div>

          {/* Add Room Form */}
          {showAddRoom && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
              <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 relative max-h-[90vh] overflow-y-auto">
                <button
                  type="button"
                  onClick={() => setShowAddRoom(false)}
                  className="absolute top-4 right-4 text-gray-400 hover:text-gray-700"
                >
                  ✕
                </button>
                <div className="text-xl font-bold mb-4">Add New Room</div>
                <form onSubmit={createRoom} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Room Number</label>
                      <input
                        type="text"
                        value={roomForm.roomNumber}
                        onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Block</label>
                      <input
                        type="text"
                        value={roomForm.block}
                        onChange={(e) => setRoomForm({ ...roomForm, block: e.target.value.toUpperCase() })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Floor</label>
                      <input
                        type="number"
                        value={roomForm.floor}
                        onChange={(e) => setRoomForm({ ...roomForm, floor: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="0"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Type</label>
                      <select
                        value={roomForm.type}
                        onChange={(e) => setRoomForm({ ...roomForm, type: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="single">Single</option>
                        <option value="double">Double</option>
                        <option value="triple">Triple</option>
                        <option value="quad">Quad</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Capacity</label>
                      <input
                        type="number"
                        value={roomForm.capacity}
                        onChange={(e) => setRoomForm({ ...roomForm, capacity: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="1"
                        max="4"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Monthly Rent (₹)</label>
                      <input
                        type="number"
                        value={roomForm.rent}
                        onChange={(e) => setRoomForm({ ...roomForm, rent: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="0"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Security Deposit (₹)</label>
                    <input
                      type="number"
                      value={roomForm.deposit}
                      onChange={(e) => setRoomForm({ ...roomForm, deposit: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      min="0"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Amenities (comma separated)</label>
                    <input
                      type="text"
                      value={roomForm.amenities.join(', ')}
                      onChange={(e) => setRoomForm({ ...roomForm, amenities: e.target.value.split(',').map(a => a.trim()) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="AC, WiFi, Study Table, Wardrobe"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <textarea
                      value={roomForm.description}
                      onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })}
                      rows="3"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowAddRoom(false)}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Create Room
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Edit Room Form */}
          {editingRoom && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
              <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 relative max-h-[90vh] overflow-y-auto">
                <button
                  type="button"
                  onClick={() => setEditingRoom(null)}
                  className="absolute top-4 right-4 text-gray-400 hover:text-gray-700"
                >
                  ✕
                </button>
                <div className="text-xl font-bold mb-4">Edit Room</div>
                <form onSubmit={updateRoom} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Room Number</label>
                      <input
                        type="text"
                        value={roomForm.roomNumber}
                        onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Block</label>
                      <input
                        type="text"
                        value={roomForm.block}
                        onChange={(e) => setRoomForm({ ...roomForm, block: e.target.value.toUpperCase() })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Floor</label>
                      <input
                        type="number"
                        value={roomForm.floor}
                        onChange={(e) => setRoomForm({ ...roomForm, floor: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="0"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Type</label>
                      <select
                        value={roomForm.type}
                        onChange={(e) => setRoomForm({ ...roomForm, type: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="single">Single</option>
                        <option value="double">Double</option>
                        <option value="triple">Triple</option>
                        <option value="quad">Quad</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Capacity</label>
                      <input
                        type="number"
                        value={roomForm.capacity}
                        onChange={(e) => setRoomForm({ ...roomForm, capacity: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="1"
                        max="4"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Monthly Rent (₹)</label>
                      <input
                        type="number"
                        value={roomForm.rent}
                        onChange={(e) => setRoomForm({ ...roomForm, rent: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="0"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Security Deposit (₹)</label>
                    <input
                      type="number"
                      value={roomForm.deposit}
                      onChange={(e) => setRoomForm({ ...roomForm, deposit: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      min="0"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Amenities (comma separated)</label>
                    <input
                      type="text"
                      value={roomForm.amenities.join(', ')}
                      onChange={(e) => setRoomForm({ ...roomForm, amenities: e.target.value.split(',').map(a => a.trim()) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="AC, WiFi, Study Table, Wardrobe"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <textarea
                      value={roomForm.description}
                      onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })}
                      rows="3"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setEditingRoom(null)}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Update Room
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Rooms Grid */}
          <div className="grid md:grid-cols-2 gap-4">
            {filteredRooms.map((room) => (
                <motion.div
                  key={room._id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6"
                >
                <div className="flex flex-wrap items-center gap-2 mb-2">
                   <span className="font-bold text-lg">Room {room.roomNumber}</span>
                   <span className="text-xs text-gray-500">Block {room.block}, Floor {room.floor}</span>
                   <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(room.maintenanceStatus === 'good' && room.currentOccupancy < room.capacity ? 'available' : room.maintenanceStatus === 'good' ? 'occupied' : 'maintenance')}`}>
                     {room.maintenanceStatus === 'good' && room.currentOccupancy < room.capacity ? 'Available' : room.maintenanceStatus === 'good' ? 'Occupied' : 'Maintenance'}
                   </span>
                   <span className="px-2 py-1 rounded-full text-xs font-semibold bg-gray-200 text-gray-700">
                     {room.type.charAt(0).toUpperCase() + room.type.slice(1)}
                   </span>
                 </div>
                <div className="flex gap-2 mb-2">
                  <button
                    onClick={() => {
                      setEditingRoom(room);
                      setRoomForm({
                        roomNumber: room.roomNumber,
                        block: room.block,
                        floor: room.floor,
                        type: room.type,
                        capacity: room.capacity,
                        amenities: room.amenities || [],
                        rent: room.rent,
                        deposit: room.deposit || '',
                        description: room.description || ''
                      });
                    }}
                    className="text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
                    title="Edit Room"
                  >
                    <Edit className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => updateRoomStatus(room._id, room.status === 'available' ? 'maintenance' : 'available')}
                    className="text-gray-400 hover:text-yellow-600 dark:hover:text-yellow-400"
                    title="Toggle Maintenance"
                  >
                    <Wrench className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => deleteRoom(room._id)}
                    className="text-gray-400 hover:text-red-600 dark:hover:text-red-400"
                    title="Delete Room"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
                <div className="mb-1">
                  <span className="font-semibold">Occupancy:</span> {room.currentOccupancy}/{room.capacity}
                </div>
                <div className="mb-1">
                  <span className="font-semibold">Rent:</span> ₹{room.rent.toLocaleString()}
                </div>
                {room.amenities && room.amenities.length > 0 && (
                  <div className="mb-1">
                    <span className="font-semibold">Amenities:</span>{' '}
                    {room.amenities.map((amenity, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full dark:bg-blue-900/30 dark:text-blue-300 mr-1"
                      >
                        {amenity}
                      </span>
                    ))}
                  </div>
                )}
                {room.occupants && room.occupants.length > 0 && (
                  <div className="mb-1">
                    <span className="font-semibold">Occupants:</span>{' '}
                    {room.occupants.map((occupant, index) => (
                      <span key={index} className="mr-2">
                        {occupant.name} ({occupant.studentId})
                      </span>
                    ))}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
          {filteredRooms.length === 0 && (
            <div className="text-center text-gray-500 py-8">
              <div className="font-semibold text-lg mb-2">No rooms found</div>
              <div className="text-sm">Try adjusting your search or filter criteria.</div>
            </div>
          )}
        </div>
      )}

      {/* Maintenance Tab */}
      {activeTab === 'maintenance' && (
        <div className="grid md:grid-cols-2 gap-4">
          {maintenanceRequests.map((request) => (
            <motion.div
              key={request._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6"
            >
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="font-bold text-lg">
                  Room {request.roomNumber} - Block {request.block}
                </span>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(request.status)}`}>
                  {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                </span>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getPriorityColor(request.priority)}`}>
                  {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
                </span>
              </div>
              <div className="mb-2">{request.description}</div>
              <div className="text-xs text-gray-700 dark:text-gray-200 mb-2 flex flex-wrap gap-4">
                <span>Student: {request.studentName} ({request.studentId})</span>
                <span>Issue Type: {request.issueType.charAt(0).toUpperCase() + request.issueType.slice(1)}</span>
                <span>Submitted: {new Date(request.submittedAt).toLocaleString()}</span>
                {request.assignedTo && (
                  <span>Assigned to: {request.assignedTo}</span>
                )}
                {request.completedAt && (
                  <span>Completed: {new Date(request.completedAt).toLocaleString()}</span>
                )}
              </div>
              {request.status !== 'completed' && request.status !== 'cancelled' && (
                <div className="flex gap-2 mt-2">
                  {request.status === 'pending' && (
                    <button
                      onClick={() => updateMaintenanceStatus(request._id, 'assigned', 'Maintenance Team A')}
                      className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Assign
                    </button>
                  )}
                  {request.status === 'assigned' && (
                    <button
                      onClick={() => updateMaintenanceStatus(request._id, 'in-progress')}
                      className="px-3 py-1 text-sm bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                    >
                      Start Work
                    </button>
                  )}
                  {request.status === 'in-progress' && (
                    <button
                      onClick={() => updateMaintenanceStatus(request._id, 'completed')}
                      className="px-3 py-1 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Mark Complete
                    </button>
                  )}
                  <button
                    onClick={() => updateMaintenanceStatus(request._id, 'cancelled')}
                    className="px-3 py-1 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </motion.div>
          ))}
          {maintenanceRequests.length === 0 && (
            <div className="text-center text-gray-500 py-8 col-span-2">
              <div className="font-semibold text-lg mb-2">No maintenance requests</div>
              <div className="text-sm">All maintenance requests will appear here.</div>
            </div>
          )}
        </div>
      )}

      {/* Allocations Tab */}
      {activeTab === 'allocations' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div className="font-semibold">Room Allocation Management</div>
            <div className="text-sm text-gray-600">
              Total Allocations: {allocations.length}
            </div>
          </div>

          <div className="overflow-x-auto bg-white dark:bg-gray-800 rounded-xl shadow">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead>
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Room</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Deposit</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Allocated Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {allocations.map((allocation) => (
                  <tr key={allocation._id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4">
                      <div className="font-semibold">{allocation.userId?.name || 'Unknown'}</div>
                      <div className="text-xs text-gray-500">{allocation.userId?.studentId || 'N/A'}</div>
                      <div className="text-xs text-gray-500">{allocation.userId?.email || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold">Room {allocation.roomId?.roomNumber || 'N/A'}</div>
                      <div className="text-xs text-gray-500">Block {allocation.roomId?.block || 'N/A'}, Floor {allocation.roomId?.floor || 'N/A'}</div>
                      <div className="text-xs text-gray-500">{allocation.roomId?.type || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div>₹{allocation.depositPaid?.toLocaleString() || '0'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(allocation.status)}`}>
                        {allocation.status?.charAt(0).toUpperCase() + allocation.status?.slice(1) || 'Unknown'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div>{allocation.allocatedDate ? new Date(allocation.allocatedDate).toLocaleDateString() : 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4 flex gap-2">
                      <button
                        onClick={() => viewAllocationDetails(allocation)}
                        className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 text-sm"
                      >
                        View Details
                      </button>
                      {allocation.status === 'allocated' && (
                        <button
                          onClick={() => updateAllocationStatus(allocation._id, 'checked_in', { checkInDate: new Date().toISOString() })}
                          className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300 text-sm"
                        >
                          Check In
                        </button>
                      )}
                      {allocation.status !== 'cancelled' && allocation.status !== 'checked_out' && (
                        <button
                          onClick={() => updateAllocationStatus(allocation._id, 'cancelled')}
                          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 text-sm"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {allocations.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center text-gray-500 py-8">
                      <div className="font-semibold text-lg mb-2">No room allocations found</div>
                      <div className="text-sm">Students haven't booked any rooms yet.</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminHostelManagement;