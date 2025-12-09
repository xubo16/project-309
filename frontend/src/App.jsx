import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline } from '@mui/material';
import { SnackbarProvider } from 'notistack';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import MainLayout from './components/Layout/MainLayout';

// Page components
import Login from './pages/Auth/Login';
import ForgotPassword from './pages/Auth/ForgotPassword';
import ResetPassword from './pages/Auth/ResetPassword';
import Dashboard from './pages/Dashboard/Dashboard';
import MyTransactions from './pages/Transactions/MyTransactions';
import CreatePurchase from './pages/Transactions/CreatePurchase';
import ProcessRedemption from './pages/Transactions/ProcessRedemption';
import CreateRedemption from './pages/Transactions/CreateRedemption';
import TransferPoints from './pages/Transactions/TransferPoints';
import EventsList from './pages/Events/EventsList';
import EventDetail from './pages/Events/EventDetail';
import ManageEvents from './pages/Events/ManageEvents';
import CreateEditEvent from './pages/Events/CreateEditEvent';
import ManageEventDetail from './pages/Events/ManageEventDetail';
import AwardPoints from './pages/Events/AwardPoints';
import MyEvents from './pages/Events/MyEvents';
import PromotionsList from './pages/Promotions/PromotionsList';
import PromotionDetail from './pages/Promotions/PromotionDetail';
import ManagePromotions from './pages/Promotions/ManagePromotions';
import CreateEditPromotion from './pages/Promotions/CreateEditPromotion';
import ManageUsers from './pages/Users/ManageUsers';
import CreateUser from './pages/Users/CreateUser';
import EditUser from './pages/Users/EditUser';
import AnalyticsDashboard from './pages/Analytics/AnalyticsDashboard';
import Profile from './pages/Profile/Profile';
import AllTransactions from './pages/Transactions/AllTransactions';

// Material-UI theme configuration
const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SnackbarProvider maxSnack={3} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <AuthProvider>
          <Router>
            <Routes>
              {/* Public routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password/:resetToken" element={<ResetPassword />} />

              {/* Protected routes (using Layout) */}
              <Route
                path="/"
                element={
                  <PrivateRoute>
                    <MainLayout />
                  </PrivateRoute>
                }
              >
                {/* Dashboard */}
                <Route index element={<Dashboard />} />

                {/* Transaction related */}
                <Route path="my-transactions" element={<MyTransactions />} />
                <Route path="create-redemption" element={<CreateRedemption />} />
                <Route path="transfer-points" element={<TransferPoints />} />
                <Route
                  path="all-transactions"
                  element={
                    <PrivateRoute requiredRole="manager">
                      <AllTransactions />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="create-purchase"
                  element={
                    <PrivateRoute requiredRole="cashier">
                      <CreatePurchase />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="process-redemption"
                  element={
                    <PrivateRoute requiredRole="cashier">
                      <ProcessRedemption />
                    </PrivateRoute>
                  }
                />

                {/* Event related */}
                <Route path="events" element={<EventsList />} />
                <Route path="events/:eventId" element={<EventDetail />} />
                <Route path="my-events" element={<MyEvents />} />

                {/* Promotion related */}
                <Route path="promotions" element={<PromotionsList />} />
                <Route path="promotions/:promotionId" element={<PromotionDetail />} />

                {/* Manager event management */}
                <Route
                  path="manage-events"
                  element={
                    <PrivateRoute requiredRole="manager">
                      <ManageEvents />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="manage-events/create"
                  element={
                    <PrivateRoute requiredRole="manager">
                      <CreateEditEvent />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="manage-events/:eventId"
                  element={
                    <PrivateRoute requiredRole="manager">
                      <ManageEventDetail />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="manage-events/:eventId/edit"
                  element={
                    <PrivateRoute requiredRole="manager">
                      <CreateEditEvent />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="manage-events/:eventId/award"
                  element={
                    <PrivateRoute>
                      <AwardPoints />
                    </PrivateRoute>
                  }
                />

                {/* Manager promotion management */}
                <Route
                  path="manage-promotions"
                  element={
                    <PrivateRoute requiredRole="manager">
                      <ManagePromotions />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="manage-promotions/new"
                  element={
                    <PrivateRoute requiredRole="manager">
                      <CreateEditPromotion />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="manage-promotions/:promotionId/edit"
                  element={
                    <PrivateRoute requiredRole="manager">
                      <CreateEditPromotion />
                    </PrivateRoute>
                  }
                />

                {/* Manager user management */}
                <Route
                  path="manage-users"
                  element={
                    <PrivateRoute requiredRole="manager">
                      <ManageUsers />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="manage-users/create"
                  element={
                    <PrivateRoute requiredRole="cashier">
                      <CreateUser />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="manage-users/:userId/edit"
                  element={
                    <PrivateRoute requiredRole="manager">
                      <EditUser />
                    </PrivateRoute>
                  }
                />

                {/* Manager analytics */}
                <Route
                  path="analytics"
                  element={
                    <PrivateRoute requiredRole="manager">
                      <AnalyticsDashboard />
                    </PrivateRoute>
                  }
                />

                {/* Profile */}
                <Route path="profile" element={<Profile />} />
              </Route>

              {/* Default redirect */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
        </AuthProvider>
      </SnackbarProvider>
    </ThemeProvider>
  );
}

export default App;
