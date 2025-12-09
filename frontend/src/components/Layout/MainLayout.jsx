import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
    AppBar,
    Box,
    Drawer,
    IconButton,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Toolbar,
    Typography,
    Avatar,
    Menu,
    MenuItem,
    Divider,
    Select,
    FormControl,
    Chip,
} from '@mui/material';
import {
    Menu as MenuIcon,
    Dashboard as DashboardIcon,
    Person as PersonIcon,
    Receipt as ReceiptIcon,
    Event as EventIcon,
    LocalOffer as PromotionIcon,
    ShoppingCart as PurchaseIcon,
    Redeem as RedeemIcon,
    People as PeopleIcon,
    BarChart as AnalyticsIcon,
    CalendarMonth as MyEventsIcon,
    Logout as LogoutIcon,
    SwapHoriz as TransferIcon,
    CardGiftcard as GiftIcon,
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { eventsAPI } from '../../api/events';

const drawerWidth = 240;

export default function MainLayout() {
    const { user, currentView, switchView, getAvailableViews, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [anchorEl, setAnchorEl] = useState(null);
    const [isOrganizer, setIsOrganizer] = useState(false);

    // Check if user is an organizer of any event
    useEffect(() => {
        const checkOrganizer = async () => {
            if (!user) {
                setIsOrganizer(false);
                return;
            }

            try {
                // Get all events (including unpublished if Manager)
                const res = await eventsAPI.getEvents({ limit: 100 });
                const events = res.data.results || [];

                console.log('[MainLayout] Checking organizer status');
                console.log('  User ID:', user.id);
                console.log('  User utorid:', user.utorid);
                console.log('  Events count:', events.length);

                // Check if any event's organizers include current user
                let userIsOrganizer = false;
                events.forEach(event => {
                    console.log(`  Event ${event.id} (${event.name}):`, {
                        hasOrganizers: !!event.organizers,
                        organizers: event.organizers || 'none',
                        organizersCount: event.organizers?.length || 0
                    });

                    if (event.organizers && Array.isArray(event.organizers)) {
                        const found = event.organizers.some(org => {
                            const match = org.id === user.id;
                            if (match) {
                                console.log(`    ✅ Found match! User ${user.id} is organizer of ${event.name}`);
                            }
                            return match;
                        });
                        if (found) {
                            userIsOrganizer = true;
                        }
                    }
                });

                console.log('[MainLayout] Final result - Is organizer:', userIsOrganizer);
                setIsOrganizer(userIsOrganizer);
            } catch (error) {
                console.error('Failed to check organizer status:', error);
                setIsOrganizer(false);
            }
        };

        checkOrganizer();
    }, [user, location.pathname]); // Re-check when route changes

    const handleDrawerToggle = () => {
        setMobileOpen(!mobileOpen);
    };

    const handleMenuOpen = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleMenuClose = () => {
        setAnchorEl(null);
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleViewChange = (event) => {
        switchView(event.target.value);
    };

    // Get menu items based on current view
    const getMenuItems = () => {
        const baseItems = [
            { text: 'Dashboard', icon: <DashboardIcon />, path: '/' },
        ];

        // Regular view menu
        if (currentView === 'regular') {
            const items = [
                ...baseItems,
                { text: 'Profile', icon: <PersonIcon />, path: '/profile' },
                { text: 'My Transactions', icon: <ReceiptIcon />, path: '/my-transactions' },
                { text: 'Redeem Points', icon: <GiftIcon />, path: '/create-redemption' },
                { text: 'Transfer Points', icon: <TransferIcon />, path: '/transfer-points' },
                { text: 'Events', icon: <EventIcon />, path: '/events' },
            ];

            // If organizer, add "My Events"
            if (isOrganizer) {
                items.push({ text: 'My Events', icon: <MyEventsIcon />, path: '/my-events' });
            }

            items.push({ text: 'Promotions', icon: <PromotionIcon />, path: '/promotions' });
            return items;
        }

        // Cashier view menu
        if (currentView === 'cashier') {
            const items = [
                ...baseItems,
                { text: 'Create Purchase', icon: <PurchaseIcon />, path: '/create-purchase' },
                { text: 'Process Redemption', icon: <RedeemIcon />, path: '/process-redemption' },
                { text: 'Create User', icon: <PeopleIcon />, path: '/manage-users/create' },
                { text: 'My Transactions', icon: <ReceiptIcon />, path: '/my-transactions' },
                { text: 'Events', icon: <EventIcon />, path: '/events' },
            ];

            // If organizer, add "My Events"
            if (isOrganizer) {
                items.push({ text: 'My Events', icon: <MyEventsIcon />, path: '/my-events' });
            }

            return items;
        }

        // Manager view menu
        if (currentView === 'manager') {
            const items = [
                ...baseItems,
                { text: 'Manage Users', icon: <PeopleIcon />, path: '/manage-users' },
                { text: 'All Transactions', icon: <ReceiptIcon />, path: '/all-transactions' },
                { text: 'Manage Events', icon: <EventIcon />, path: '/manage-events' },
            ];

            // If organizer, add "My Events"
            if (isOrganizer) {
                items.push({ text: 'My Events', icon: <MyEventsIcon />, path: '/my-events' });
            }

            items.push(
                { text: 'Manage Promotions', icon: <PromotionIcon />, path: '/manage-promotions' },
                { text: 'Analytics', icon: <AnalyticsIcon />, path: '/analytics' }
            );
            return items;
        }

        return baseItems;
    };

    const menuItems = getMenuItems();
    const availableViews = getAvailableViews(user?.role);

    // View display names
    const viewNames = {
        regular: 'Regular User',
        cashier: 'Cashier',
        manager: 'Manager',
        superuser: 'Superuser',
    };

    const drawer = (
        <div>
            <Toolbar>
                <Typography variant="h6" noWrap component="div">
                    CSSU Loyalty Program
                </Typography>
            </Toolbar>
            <Divider />

            {/* Role switcher */}
            {availableViews.length > 1 && (
                <Box sx={{ p: 2 }}>
                    <FormControl fullWidth size="small">
                        <Select
                            value={currentView}
                            onChange={handleViewChange}
                            displayEmpty
                        >
                            {availableViews.map((view) => (
                                <MenuItem key={view} value={view}>
                                    {viewNames[view]}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                </Box>
            )}

            <Divider />

            {/* Menu list */}
            <List>
                {menuItems.map((item) => (
                    <ListItem key={item.text} disablePadding>
                        <ListItemButton
                            selected={location.pathname === item.path}
                            onClick={() => {
                                navigate(item.path);
                                setMobileOpen(false);
                            }}
                        >
                            <ListItemIcon>{item.icon}</ListItemIcon>
                            <ListItemText primary={item.text} />
                        </ListItemButton>
                    </ListItem>
                ))}
            </List>
        </div>
    );

    return (
        <Box sx={{ display: 'flex' }}>
            {/* Top navigation bar */}
            <AppBar
                position="fixed"
                sx={{
                    width: { sm: `calc(100% - ${drawerWidth}px)` },
                    ml: { sm: `${drawerWidth}px` },
                }}
            >
                <Toolbar>
                    <IconButton
                        color="inherit"
                        edge="start"
                        onClick={handleDrawerToggle}
                        sx={{ mr: 2, display: { sm: 'none' } }}
                    >
                        <MenuIcon />
                    </IconButton>

                    <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
                        {viewNames[currentView]}
                    </Typography>

                    {/* Points display */}
                    <Chip
                        label={`${user?.points || 0} Points`}
                        color="warning"
                        sx={{ mr: 2 }}
                    />

                    {/* User menu */}
                    <IconButton onClick={handleMenuOpen} color="inherit">
                        <Avatar
                            sx={{ width: 32, height: 32 }}
                            src={user?.avatarUrl ? (user.avatarUrl.startsWith('http') ? user.avatarUrl : `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}${user.avatarUrl}`) : undefined}
                        >
                            {user?.name?.charAt(0) || user?.utorid?.charAt(0) || 'U'}
                        </Avatar>
                    </IconButton>

                    <Menu
                        anchorEl={anchorEl}
                        open={Boolean(anchorEl)}
                        onClose={handleMenuClose}
                    >
                        <MenuItem disabled>
                            <Typography variant="body2" color="text.secondary">
                                {user?.name}
                            </Typography>
                        </MenuItem>
                        <MenuItem disabled>
                            <Typography variant="caption" color="text.secondary">
                                {user?.utorid}
                            </Typography>
                        </MenuItem>
                        <Divider />
                        <MenuItem
                            onClick={() => {
                                navigate('/profile');
                                handleMenuClose();
                            }}
                        >
                            <ListItemIcon>
                                <PersonIcon fontSize="small" />
                            </ListItemIcon>
                            Profile
                        </MenuItem>
                        <MenuItem onClick={handleLogout}>
                            <ListItemIcon>
                                <LogoutIcon fontSize="small" />
                            </ListItemIcon>
                            Logout
                        </MenuItem>
                    </Menu>
                </Toolbar>
            </AppBar>

            {/* Sidebar */}
            <Box
                component="nav"
                sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
            >
                {/* Mobile drawer */}
                <Drawer
                    variant="temporary"
                    open={mobileOpen}
                    onClose={handleDrawerToggle}
                    ModalProps={{ keepMounted: true }}
                    sx={{
                        display: { xs: 'block', sm: 'none' },
                        '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
                    }}
                >
                    {drawer}
                </Drawer>

                {/* Desktop drawer */}
                <Drawer
                    variant="permanent"
                    sx={{
                        display: { xs: 'none', sm: 'block' },
                        '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
                    }}
                    open
                >
                    {drawer}
                </Drawer>
            </Box>

            {/* Main content area */}
            <Box
                component="main"
                sx={{
                    flexGrow: 1,
                    p: 3,
                    width: { sm: `calc(100% - ${drawerWidth}px)` },
                    mt: 8,
                }}
            >
                <Outlet />
            </Box>
        </Box>
    );
}

