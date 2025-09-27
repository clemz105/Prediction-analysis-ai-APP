import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { useNavigate } from 'react-router-dom';

const BuildingPage = () => {
  const [buildings, setBuildings] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [newBuilding, setNewBuilding] = useState({
    name: '',
    area: '',
    location: ''
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchBuildings = async () => {
      try {
        const data = await apiService.getBuildings();
        setBuildings(data.buildings);
      } catch (error) {
        console.error('Failed to fetch buildings:', error);
      }
    };

    fetchBuildings();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewBuilding(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await apiService.addBuilding({
        name: newBuilding.name,
        area: parseFloat(newBuilding.area),
        location: newBuilding.location
      });
      
      setBuildings(prev => [...prev, {
        id: response.building_id,
        name: newBuilding.name,
        area: newBuilding.area,
        location: newBuilding.location
      }]);
      
      setNewBuilding({ name: '', area: '', location: '' });
      setShowForm(false);
    } catch (error) {
      console.error('Failed to add building:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <button 
        className="mb-4 text-blue-600 hover:underline"
        onClick={() => navigate('/')}
      >
        &larr; Back to Dashboard
      </button>
      
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Building Management</h1>
        <button
          className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Cancel' : 'Add New Building'}
        </button>
      </div>
      
      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow mb-8">
          <h2 className="text-xl font-semibold mb-4">Add New Building</h2>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block mb-2">Building Name</label>
                <input
                  type="text"
                  name="name"
                  value={newBuilding.name}
                  onChange={handleChange}
                  className="w-full p-2 border rounded"
                  required
                />
              </div>
              <div>
                <label className="block mb-2">Area (m²)</label>
                <input
                  type="number"
                  name="area"
                  value={newBuilding.area}
                  onChange={handleChange}
                  className="w-full p-2 border rounded"
                  required
                />
              </div>
            </div>
            
            <div className="mb-4">
              <label className="block mb-2">Location</label>
              <input
                type="text"
                name="location"
                value={newBuilding.location}
                onChange={handleChange}
                className="w-full p-2 border rounded"
                required
              />
            </div>
            
            <button
              type="submit"
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
              disabled={loading}
            >
              {loading ? 'Saving...' : 'Save Building'}
            </button>
          </form>
        </div>
      )}
      
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Area (m²)</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {buildings.map(building => (
              <tr key={building.id}>
                <td className="px-6 py-4 whitespace-nowrap">{building.name}</td>
                <td className="px-6 py-4 whitespace-nowrap">{building.area}</td>
                <td className="px-6 py-4 whitespace-nowrap">{building.location}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <button
                    className="text-blue-600 hover:text-blue-800"
                    onClick={() => navigate('/prediction', { state: { building } })}
                  >
                    Analyze
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default BuildingPage;