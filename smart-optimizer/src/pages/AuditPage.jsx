import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { useNavigate } from 'react-router-dom';

const AuditPage = () => {
  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAudits = async () => {
      setLoading(true);
      try {
        const data = await apiService.getAudits();
        setAudits(data.audits);
      } catch (error) {
        console.error('Failed to fetch audits:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAudits();
  }, []);

  return (
    <div className="container mx-auto px-4 py-8">
      <button 
        className="mb-4 text-blue-600 hover:underline"
        onClick={() => navigate('/')}
      >
        &larr; Back to Dashboard
      </button>
      
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Energy Audit History</h1>
      </div>
      
      {loading ? (
        <p>Loading audit history...</p>
      ) : audits.length === 0 ? (
        <p>No audit records found.</p>
      ) : (
        <div className="space-y-4">
          {audits.map((audit, index) => (
            <div key={index} className="bg-white p-6 rounded-lg shadow">
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-medium">
                  Audit on {new Date(audit.timestamp).toLocaleString()}
                </h3>
                <span className="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded">
                  {audit.data.predicted_energy} kWh
                </span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <h4 className="font-medium mb-1">Weather Conditions</h4>
                  <p>Temp: {audit.data.weather_data.temperature}°C</p>
                  <p>Humidity: {audit.data.weather_data.humidity}%</p>
                </div>
                <div>
                  <h4 className="font-medium mb-1">Energy Prices</h4>
                  <p>Current: ${audit.data.energy_prices.current_price}/kWh</p>
                </div>
              </div>
              
              {audit.data.recommendations.length > 0 ? (
                <div>
                  <h4 className="font-medium mb-2">Recommendations</h4>
                  <ul className="space-y-2">
                    {audit.data.recommendations.map((rec, i) => (
                      <li key={i} className="p-2 bg-gray-50 rounded">
                        <p><span className="font-medium">{rec.component}:</span> {rec.action}</p>
                        <p className="text-sm text-gray-600">Estimated savings: {rec.estimated_savings}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-green-600">No optimization needed - efficient usage!</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AuditPage;