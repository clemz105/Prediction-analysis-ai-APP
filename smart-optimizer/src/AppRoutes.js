// src/AppRoutes.js
// import React from 'react';
// import { Routes, Route } from 'react-router-dom';
// import PrivateRoute from './components/Shared/PrivateRoute';
// import LoginPage from './pages/LoginPage';
// import DashboardPage from './pages/DashboardPage';

// const AppRoutes = () => {
//   return (
//     <Routes>
//       <Route path="/login" element={<LoginPage />} />
//   <Route 
//   path="/dashboard" 
//   element={
//     <PrivateRoute>
//       <DashboardPage />
//     </PrivateRoute>
//   } 
// />
//     </Routes>
//   );
// };

// export default AppRoutes;



// src/AppRoutes.js
import React from 'react';
import { Routes, Route } from 'react-router-dom';
import PrivateRoute from './components/Shared/PrivateRoute';
import LoginPage from './pages/LoginPage';
// import DashboardPage from './pages/DashboardPage';
// import FinancialRiskPage from './pages/FinancialRiskPage';
import FinancialRiskDashboard from './components/FinancialRiskDashboard/FinancialRiskDashboard';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<LoginPage />} />
      
      {/* Private Routes */}
      {/* <Route 
        path="/dashboard" 
        element={
          <PrivateRoute>
            <DashboardPage />
          </PrivateRoute>
        } 
      /> */}
      
      <Route 
        path="/FinancialRiskDashboard" 
        element={
          <PrivateRoute>
            <FinancialRiskDashboard  />
          </PrivateRoute>
        } 
      />
      
      {/* Optional: Redirect base path */}
      {/* <Route path="/" element={<Navigate to="/dashboard" replace />} /> */}
    </Routes>
  );
};

export default AppRoutes;