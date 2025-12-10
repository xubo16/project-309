import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    CircularProgress,
    Alert,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Chip,
    TextField,
    Grid,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    TablePagination,
} from '@mui/material';
import { Edit as EditIcon, Add as AddIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { usersAPI } from '../../api/users';
import { format, parseISO, isValid } from 'date-fns';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext';

export default function ManageUsers() {
    const navigate = useNavigate();
    const { enqueueSnackbar } = useSnackbar();
    const { hasRole } = useAuth();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [totalCount, setTotalCount] = useState(0);
    const [filters, setFilters] = useState({
        name: '',
        role: '',
        verified: '',
        suspicious: '',
        activated: '',
    });

    useEffect(() => {
        if (hasRole('manager')) {
            fetchUsers();
        }
    }, [hasRole, page, rowsPerPage, filters]);

    // Safe date formatter that handles invalid dates
    const formatDate = (dateString, formatStr = 'yyyy-MM-dd') => {
        if (!dateString) return '-';
        try {
            const date = typeof dateString === 'string' ? parseISO(dateString) : new Date(dateString);
            if (isValid(date)) {
                return format(date, formatStr);
            }
            return 'Invalid Date';
        } catch (error) {
            console.error('Date formatting error:', error, dateString);
            return 'Invalid Date';
        }
    };

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const params = {
                page: page + 1,
                limit: rowsPerPage,
            };

            if (filters.name) params.name = filters.name;
            if (filters.role) params.role = filters.role;
            if (filters.verified !== '') params.verified = filters.verified;
            if (filters.suspicious !== '') params.suspicious = filters.suspicious;
            if (filters.activated !== '') params.activated = filters.activated;

            const res = await usersAPI.getUsers(params);
            setUsers(res.data.results || []);
            setTotalCount(res.data.count || 0);
        } catch (error) {
            console.error('Failed to fetch users:', error);
            enqueueSnackbar('Failed to load user list', { variant: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const handleChangePage = (event, newPage) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const handleFilterChange = (field, value) => {
        setFilters(prev => ({ ...prev, [field]: value }));
        setPage(0);
    };

    const getRoleColor = (role) => {
        switch (role) {
            case 'superuser': return 'error';
            case 'manager': return 'warning';
            case 'cashier': return 'info';
            case 'regular': return 'default';
            default: return 'default';
        }
    };

    const getRoleLabel = (role) => {
        const labels = {
            superuser: 'Superuser',
            manager: 'Manager',
            cashier: 'Cashier',
            regular: 'Regular User',
        };
        return labels[role] || role;
    };

    if (!hasRole('manager')) {
        return (
            <Box sx={{ p: 3 }}>
                <Alert severity="error">You do not have permission to access this page.</Alert>
            </Box>
        );
    }

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Typography variant="h4">User Management</Typography>
                {hasRole('cashier') && (
                    <Button
                        variant="contained"
                        color="primary"
                        startIcon={<AddIcon />}
                        onClick={() => navigate('/manage-users/create')}
                    >
                        Create New User
                    </Button>
                )}
            </Box>

            {/* Filters */}
            <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
                <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
                    Filter Users
                </Typography>
                <Grid container spacing={3}>
                    <Grid item xs={12} sm={6} md={3}>
                        <TextField
                            fullWidth
                            label="Search User"
                            value={filters.name}
                            onChange={(e) => handleFilterChange('name', e.target.value)}
                            size="medium"
                            variant="outlined"
                            InputLabelProps={{
                                shrink: true,
                            }}
                            placeholder="UTorID or Name"
                        />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                        <FormControl fullWidth size="medium" variant="outlined">
                            <InputLabel shrink>Role</InputLabel>
                            <Select
                                value={filters.role}
                                label="Role"
                                onChange={(e) => handleFilterChange('role', e.target.value)}
                                displayEmpty
                            >
                                <MenuItem value="">All Roles</MenuItem>
                                <MenuItem value="regular">Regular User</MenuItem>
                                <MenuItem value="cashier">Cashier</MenuItem>
                                <MenuItem value="manager">Manager</MenuItem>
                                <MenuItem value="superuser">Superuser</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={2}>
                        <FormControl fullWidth size="medium" variant="outlined">
                            <InputLabel shrink>Verified</InputLabel>
                            <Select
                                value={filters.verified}
                                label="Verified"
                                onChange={(e) => handleFilterChange('verified', e.target.value)}
                                displayEmpty
                            >
                                <MenuItem value="">All</MenuItem>
                                <MenuItem value="true">Verified</MenuItem>
                                <MenuItem value="false">Unverified</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={2}>
                        <FormControl fullWidth size="medium" variant="outlined">
                            <InputLabel shrink>Suspicious</InputLabel>
                            <Select
                                value={filters.suspicious}
                                label="Suspicious"
                                onChange={(e) => handleFilterChange('suspicious', e.target.value)}
                                displayEmpty
                            >
                                <MenuItem value="">All</MenuItem>
                                <MenuItem value="true">Suspicious</MenuItem>
                                <MenuItem value="false">Normal</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={2}>
                        <FormControl fullWidth size="medium" variant="outlined">
                            <InputLabel shrink>Activated</InputLabel>
                            <Select
                                value={filters.activated}
                                label="Activated"
                                onChange={(e) => handleFilterChange('activated', e.target.value)}
                                displayEmpty
                            >
                                <MenuItem value="">All</MenuItem>
                                <MenuItem value="true">Activated</MenuItem>
                                <MenuItem value="false">Not Activated</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={2}>
                        <Button
                            variant="outlined"
                            fullWidth
                            color="primary"
                            onClick={() => {
                                setFilters({ name: '', role: '', verified: '', suspicious: '', activated: '' });
                                setPage(0);
                            }}
                            sx={{
                                height: '100%',
                                textTransform: 'none',
                                fontWeight: 600,
                            }}
                        >
                            Clear Filters
                        </Button>
                    </Grid>
                </Grid>
            </Paper>

            {loading ? (
                <Box display="flex" justifyContent="center" p={3}>
                    <CircularProgress />
                </Box>
            ) : users.length === 0 ? (
                <Alert severity="info">No users found</Alert>
            ) : (
                <>
                    <TableContainer component={Paper}>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell>ID</TableCell>
                                    <TableCell>UTorID</TableCell>
                                    <TableCell>Name</TableCell>
                                    <TableCell>Email</TableCell>
                                    <TableCell>Role</TableCell>
                                    <TableCell>Points</TableCell>
                                    <TableCell>Verification Status</TableCell>
                                    <TableCell>Suspicious Status</TableCell>
                                    <TableCell>Activation Status</TableCell>
                                    <TableCell>Registration Date</TableCell>
                                    <TableCell>Last Login</TableCell>
                                    <TableCell>Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {users.map((user) => (
                                    <TableRow key={user.id}>
                                        <TableCell>{user.id}</TableCell>
                                        <TableCell>{user.utorid}</TableCell>
                                        <TableCell>{user.name}</TableCell>
                                        <TableCell>{user.email}</TableCell>
                                        <TableCell>
                                            <Chip
                                                label={getRoleLabel(user.role)}
                                                color={getRoleColor(user.role)}
                                                size="small"
                                            />
                                        </TableCell>
                                        <TableCell>{user.points}</TableCell>
                                        <TableCell>
                                            {user.verified ? (
                                                <Chip label="Verified" color="success" size="small" />
                                            ) : (
                                                <Chip label="Unverified" color="default" size="small" />
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {user.suspicious ? (
                                                <Chip label="Suspicious" color="error" size="small" />
                                            ) : (
                                                <Chip label="Normal" color="success" size="small" />
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {user.lastLogin ? (
                                                <Chip label="Activated" color="success" size="small" />
                                            ) : (
                                                <Chip label="Not Activated" color="default" size="small" />
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {formatDate(user.createdAt)}
                                        </TableCell>
                                        <TableCell>
                                            {formatDate(user.lastLogin, 'yyyy-MM-dd HH:mm')}
                                        </TableCell>
                                        <TableCell>
                                            <IconButton
                                                color="primary"
                                                onClick={() => navigate(`/manage-users/${user.id}/edit`)}
                                            >
                                                <EditIcon />
                                            </IconButton>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>

                    <TablePagination
                        component="div"
                        count={totalCount}
                        page={page}
                        onPageChange={handleChangePage}
                        rowsPerPage={rowsPerPage}
                        onRowsPerPageChange={handleChangeRowsPerPage}
                        labelRowsPerPage="Rows per page:"
                        labelDisplayedRows={({ from, to, count }) => `${from}-${to} of ${count}`}
                    />
                </>
            )}
        </Box>
    );
}

