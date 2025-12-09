import React from 'react';
import { useAuth } from '../../context/AuthContext';
import RegularDashboard from './RegularDashboard';
import CashierDashboard from './CashierDashboard';
import ManagerDashboard from './ManagerDashboard';

export default function Dashboard() {
    const { currentView } = useAuth();

    // Display different Dashboard based on current view
    if (currentView === 'regular') {
        return <RegularDashboard />;
    }

    if (currentView === 'cashier') {
        return <CashierDashboard />;
    }

    if (currentView === 'manager' || currentView === 'superuser') {
        return <ManagerDashboard />;
    }

    return <RegularDashboard />;
}

