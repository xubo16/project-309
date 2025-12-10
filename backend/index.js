#!/usr/bin/env node
'use strict';

// Load environment variables FIRST (before reading PORT)
require('dotenv').config();

const port = (() => {
    // Railway automatically sets PORT environment variable
    // Check this FIRST - Railway will provide a random port like 6432, 5432, etc.
    if (process.env.PORT) {
        const portNum = parseInt(process.env.PORT, 10);
        console.log(`[PORT] Railway provided PORT: ${portNum}`);
        return portNum;
    }

    // Fallback: check command line argument (for local development)
    const args = process.argv;
    if (args.length >= 3) {
        const num = parseInt(args[2], 10);
        if (!isNaN(num)) {
            console.log(`[PORT] Using command line argument: ${num}`);
            return num;
        }
    }

    // No PORT found - this should not happen in Railway
    console.error('[PORT] ERROR: No PORT environment variable found!');
    console.error('[PORT] Railway should automatically set PORT. Check Railway settings.');
    process.exit(1);
})();
const express = require("express");
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { expressjwt: expressJwt } = require('express-jwt');
const multer = require('multer');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const { Resend } = require('resend');
const path = require('path');

const app = express();
const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// Middleware
app.use(cors({
    origin: true, // Allow all origins
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

// Health check endpoint
app.get('/', (req, res) => {
    res.json({ message: 'XUBOOST API', status: 'ok' });
});

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
}
if (!fs.existsSync('uploads/avatars')) {
    fs.mkdirSync('uploads/avatars', { recursive: true });
}

// JWT Middleware
const requireAuth = expressJwt({
    secret: JWT_SECRET,
    algorithms: ['HS256'],
    requestProperty: 'auth',
    credentialsRequired: true
});

// Optional auth middleware
const optionalAuth = expressJwt({
    secret: JWT_SECRET,
    algorithms: ['HS256'],
    requestProperty: 'auth',
    credentialsRequired: false
});

// File upload configuration  
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/avatars/');
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        const utorid = req.auth ? req.auth.utorid : 'unknown';
        cb(null, utorid + ext);
    }
});

const upload = multer({ storage });

// Conditional file upload middleware - only apply for multipart/form-data
const conditionalUpload = (req, res, next) => {
    const contentType = req.get('Content-Type') || '';
    if (contentType.includes('multipart/form-data')) {
        // Preserve original body for multipart requests
        let originalBody = {};
        try {
            if (req.body && typeof req.body === 'object') {
                originalBody = JSON.parse(JSON.stringify(req.body));
            }
        } catch (e) {
            // If parsing fails, use empty object
            originalBody = {};
        }
        return upload.single('avatar')(req, res, (err) => {
            // If no file is uploaded, multer might throw an error, but we should still continue
            if (err && err.code !== 'LIMIT_UNEXPECTED_FILE') {
                return next(err);
            }
            // Restore body if multer cleared it or if body is empty
            if (!req.body || typeof req.body !== 'object' || Object.keys(req.body).length === 0) {
                req.body = originalBody;
            }
            next();
        });
    }
    // For non-multipart requests, ensure body is preserved
    if (!req.body || typeof req.body !== 'object') {
        req.body = {};
    }
    next();
};

// Rate limiting for password resets (in-memory)
const resetRateLimiter = {};

// Helper functions
function validateEmail(email) {
    // Accept any valid email format
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateUofTEmail(email) {
    // UofT email validation (for specific scenarios)
    return /^[^\s@]+@mail\.utoronto\.ca$/.test(email);
}

function validateUtorid(utorid) {
    return /^[a-zA-Z0-9]{7,8}$/.test(utorid);
}

function validatePassword(password) {
    if (password.length < 8 || password.length > 20) return false;
    if (!/[A-Z]/.test(password)) return false;
    if (!/[a-z]/.test(password)) return false;
    if (!/[0-9]/.test(password)) return false;
    if (!/[^A-Za-z0-9]/.test(password)) return false;
    return true;
}

async function getUserFromAuth(auth) {
    if (!auth || !auth.utorid) {
        return null;
    }
    return await prisma.user.findUnique({
        where: { utorid: auth.utorid }
    });
}

function hasRole(user, requiredRole) {
    if (!user || !user.role) {
        return false;
    }
    const roleHierarchy = { regular: 0, cashier: 1, manager: 2, superuser: 3 };
    return roleHierarchy[user.role] >= roleHierarchy[requiredRole];
}

async function getAvailablePromotions(userId) {
    try {
        const now = new Date();
        const promotions = await prisma.promotion.findMany({
            where: {
                type: 'onetime',
                startTime: { lte: now },
                endTime: { gte: now }
            }
        });

        const used = await prisma.userPromotion.findMany({
            where: { userId },
            select: { promotionId: true }
        });

        const usedIds = new Set(used.map(u => u.promotionId));
        return promotions.filter(p => !usedIds.has(p.id));
    } catch (error) {
        console.error('Error in getAvailablePromotions:', error);
        return [];
    }
}

function parseBoolean(value) {
    if (value === null || value === undefined) {
        return null;
    }
    if (typeof value === 'boolean') {
        return value;
    }
    if (typeof value === 'number') {
        if (value === 1) return true;
        if (value === 0) return false;
    }
    if (typeof value === 'string') {
        const normalized = value.trim().toLowerCase();
        if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
        if (['false', '0', 'no', 'off'].includes(normalized)) return false;
    }
    return null;
}

function parseNumber(value) {
    if (value === undefined || value === null) {
        return null;
    }
    if (typeof value === 'number' && !Number.isNaN(value)) {
        return value;
    }
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (trimmed === '') {
            return null;
        }
        const parsed = Number(trimmed);
        if (!Number.isNaN(parsed)) {
            return parsed;
        }
    }
    return null;
}

function parseInteger(value) {
    const parsed = parseNumber(value);
    if (parsed !== null && Number.isInteger(parsed)) {
        return parsed;
    }
    return null;
}

function normalizePromotionType(value) {
    if (value === undefined || value === null) {
        return null;
    }
    const normalized = String(value).trim().toLowerCase();
    if (normalized === 'automatic') return 'automatic';
    if (normalized === 'onetime' || normalized === 'one-time') return 'onetime';
    return null;
}

function safeParseJsonArray(value) {
    try {
        if (value === null || value === undefined || value === '') return [];
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

// POST /users - Register a new user
app.post('/users', requireAuth, async (req, res) => {
    try {
        console.log('[POST /users] Request received:', { body: req.body, auth: req.auth?.utorid });
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser || !hasRole(currentUser, 'cashier')) {
            console.log('[POST /users] Forbidden - user role:', currentUser?.role);
            return res.status(403).json({ error: 'Forbidden' });
        }

        const { utorid, name, email } = req.body;

        if (!utorid || !name || !email) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        if (!validateUtorid(utorid)) {
            return res.status(400).json({ error: 'Invalid utorid' });
        }

        if (!validateEmail(email)) {
            return res.status(400).json({ error: 'Invalid email' });
        }

        if (name.length < 1 || name.length > 50) {
            return res.status(400).json({ error: 'Invalid name length' });
        }

        // Check for extra fields
        const allowedFields = ['utorid', 'name', 'email'];
        const extraFields = Object.keys(req.body).filter(k => !allowedFields.includes(k));
        if (extraFields.length > 0) {
            return res.status(400).json({ error: 'Extra fields not allowed' });
        }

        const resetToken = uuidv4();
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);

        const user = await prisma.user.create({
            data: {
                utorid,
                name,
                email,
                password: '',
                resetToken,
                resetTokenExpiry: expiresAt,
                verified: false
            }
        });

        console.log('[POST /users] User created successfully:', { id: user.id, utorid: user.utorid });
        res.status(201).json({
            id: user.id,
            utorid: user.utorid,
            name: user.name,
            email: user.email,
            verified: user.verified,
            expiresAt: user.resetTokenExpiry.toISOString(),
            resetToken: user.resetToken
        });
    } catch (error) {
        console.error('[POST /users] Error:', error.message, error.code);
        if (error.code === 'P2002') {
            return res.status(409).json({ error: 'User already exists' });
        }
        res.status(500).json({ error: error.message });
    }
});

// GET /users - List users
app.get('/users', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser || !hasRole(currentUser, 'manager')) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        const { name, role, verified, suspicious, activated, page = 1, limit = 10 } = req.query;

        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);

        // Validate pagination parameters
        if (isNaN(pageNum) || pageNum < 1) {
            return res.status(400).json({ error: 'Invalid page parameter' });
        }
        if (isNaN(limitNum) || limitNum < 1) {
            return res.status(400).json({ error: 'Invalid limit parameter' });
        }

        const where = {};
        if (name) {
            where.OR = [
                { utorid: { contains: name } },
                { name: { contains: name } }
            ];
        }
        if (role) where.role = role;
        if (verified !== undefined) where.verified = verified === 'true';
        if (suspicious !== undefined) where.suspicious = suspicious === 'true';
        if (activated !== undefined) {
            if (activated === 'true') {
                where.lastLogin = { not: null };
            } else {
                where.lastLogin = null;
            }
        }

        const count = await prisma.user.count({ where });
        const results = await prisma.user.findMany({
            where,
            skip: (pageNum - 1) * limitNum,
            take: limitNum,
            select: {
                id: true,
                utorid: true,
                name: true,
                email: true,
                birthday: true,
                role: true,
                points: true,
                createdAt: true,
                lastLogin: true,
                verified: true,
                suspicious: true,
                avatarUrl: true
            }
        });

        res.json({ count, results });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /users/me
app.get('/users/me', requireAuth, async (req, res) => {
    try {
        console.log('[GET /users/me] Request received');
        const user = await getUserFromAuth(req.auth);
        if (!user) {
            console.log('[GET /users/me] No user found');
            return res.status(401).json({ error: 'Unauthorized' });
        }
        console.log('[GET /users/me] User:', { id: user.id, utorid: user.utorid, verified: user.verified });

        const availablePromotions = await getAvailablePromotions(user.id);

        res.json({
            id: user.id,
            utorid: user.utorid,
            name: user.name,
            email: user.email,
            birthday: user.birthday,
            role: user.role,
            points: user.points,
            createdAt: user.createdAt.toISOString(),
            lastLogin: user.lastLogin ? user.lastLogin.toISOString() : null,
            verified: user.verified,
            avatarUrl: user.avatarUrl,
            promotions: (availablePromotions || []).map(p => ({
                id: p.id,
                name: p.name,
                minSpending: p.minSpending,
                rate: p.rate,
                points: p.points
            }))
        });
    } catch (error) {
        console.error('Error in GET /users/me:', error);
        res.status(500).json({ error: error.message });
    }
});

// PATCH /users/me/password
app.patch('/users/me/password', requireAuth, async (req, res) => {
    try {
        const user = await getUserFromAuth(req.auth);
        if (!user) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        // Check for empty payload
        if (!req.body || Object.keys(req.body).length === 0) {
            return res.status(400).json({ error: 'Empty payload' });
        }

        const { old: oldPassword, new: newPassword } = req.body;

        if (!oldPassword || !newPassword) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        if (!validatePassword(newPassword)) {
            return res.status(400).json({ error: 'Invalid password' });
        }

        const isValid = await bcrypt.compare(oldPassword, user.password);
        if (!isValid) {
            return res.status(403).json({ error: 'Incorrect password' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await prisma.user.update({
            where: { id: user.id },
            data: { password: hashedPassword }
        });

        res.json({ message: 'Password updated' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PATCH /users/me
app.patch('/users/me', requireAuth, conditionalUpload, async (req, res) => {
    try {
        console.log('[PATCH /users/me] Request received:', { body: req.body });
        const user = await getUserFromAuth(req.auth);
        if (!user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        // Ensure req.body exists and is an object
        if (!req.body || typeof req.body !== 'object') {
            req.body = {};
        }

        // Check for empty payload
        if (Object.keys(req.body).length === 0) {
            return res.status(400).json({ error: 'Empty payload' });
        }

        const { name, email, birthday } = req.body || {};
        console.log('[PATCH /users/me] Fields:', { name, email, birthday, hasFile: !!req.file });
        const updateData = {};

        if (name !== undefined && name !== null) {
            console.log('[PATCH /users/me] Validating name:', name);
            if (typeof name !== 'string' || name.length < 1 || name.length > 50) {
                console.log('[PATCH /users/me] Invalid name length');
                return res.status(400).json({ error: 'Invalid name length' });
            }
            updateData.name = name;
        }

        if (email !== undefined && email !== null) {
            console.log('[PATCH /users/me] Validating email:', email);
            if (typeof email !== 'string' || !validateEmail(email)) {
                console.log('[PATCH /users/me] Invalid email');
                return res.status(400).json({ error: 'Invalid email' });
            }
            // Only update if email is different from current email
            if (email !== user.email) {
                // Check if email is already used by another user
                const existingUser = await prisma.user.findUnique({ where: { email } });
                if (existingUser && existingUser.id !== user.id) {
                    console.log('[PATCH /users/me] Email already in use');
                    return res.status(400).json({ error: 'Email already in use' });
                }
                updateData.email = email;
            } else {
                console.log('[PATCH /users/me] Email unchanged, skipping update');
            }
        }

        if (birthday !== undefined && birthday !== null) {
            console.log('[PATCH /users/me] Validating birthday:', birthday);
            if (typeof birthday !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(birthday)) {
                console.log('[PATCH /users/me] Invalid birthday format');
                return res.status(400).json({ error: 'Invalid birthday format' });
            }
            // Validate that the date is actually valid (e.g., not 1990-13-41)
            const [year, month, day] = birthday.split('-').map(Number);
            // Validate ranges first
            if (month < 1 || month > 12 || day < 1 || day > 31) {
                console.log('[PATCH /users/me] Invalid birthday date - out of range');
                return res.status(400).json({ error: 'Invalid birthday format' });
            }
            // Use UTC to avoid timezone issues
            const date = new Date(Date.UTC(year, month - 1, day));
            if (isNaN(date.getTime()) ||
                date.getUTCFullYear() !== year ||
                date.getUTCMonth() !== month - 1 ||
                date.getUTCDate() !== day) {
                console.log('[PATCH /users/me] Invalid birthday date');
                return res.status(400).json({ error: 'Invalid birthday format' });
            }
            updateData.birthday = birthday;
        }

        // Handle avatar upload
        if (req.file) {
            console.log('[PATCH /users/me] File uploaded:', req.file.filename);
            updateData.avatarUrl = '/uploads/avatars/' + req.file.filename;
        }

        // Only update if there's something to update
        if (Object.keys(updateData).length === 0) {
            console.log('[PATCH /users/me] No valid fields to update');
            return res.status(400).json({ error: 'No valid fields to update' });
        }

        // If only name is being updated and it's the same as current name, and no file was uploaded, return error
        if (Object.keys(updateData).length === 1 &&
            updateData.name &&
            updateData.name === user.name &&
            !req.file) {
            console.log('[PATCH /users/me] No actual changes detected');
            return res.status(400).json({ error: 'No changes detected' });
        }
        console.log('[PATCH /users/me] updateData:', updateData);

        const updated = await prisma.user.update({
            where: { id: user.id },
            data: updateData
        });

        const response = {
            id: updated.id,
            utorid: updated.utorid,
            name: updated.name,
            email: updated.email,
            birthday: updated.birthday,
            role: updated.role,
            points: updated.points,
            createdAt: updated.createdAt.toISOString(),
            lastLogin: updated.lastLogin ? updated.lastLogin.toISOString() : null,
            verified: updated.verified,
            avatarUrl: updated.avatarUrl
        };
        console.log('[PATCH /users/me] Response:', response);
        res.json(response);
    } catch (error) {
        console.log('[PATCH /users/me] Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// GET /users/:userId
app.get('/users/:userId', requireAuth, async (req, res) => {
    try {
        console.log('[GET /users/:userId] ===== REQUEST START =====');
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser) {
            console.log('[GET /users/:userId] No current user found');
            return res.status(401).json({ error: 'Unauthorized' });
        }
        console.log('[GET /users/:userId] Current user:', currentUser.utorid, 'role:', currentUser.role);

        if (!hasRole(currentUser, 'cashier')) {
            console.log('[GET /users/:userId] User does not have cashier role, forbidden');
            return res.status(403).json({ error: 'Forbidden' });
        }

        const userId = parseInt(req.params.userId);
        console.log('[GET /users/:userId] Fetching user with ID:', userId);

        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            console.log('[GET /users/:userId] User not found');
            return res.status(404).json({ error: 'User not found' });
        }

        console.log('[GET /users/:userId] User from DB - suspicious:', user.suspicious, 'type:', typeof user.suspicious);
        console.log('[GET /users/:userId] Is current user manager?', hasRole(currentUser, 'manager'));

        if (hasRole(currentUser, 'manager')) {
            const availablePromotions = await getAvailablePromotions(userId);
            console.log('[GET /users/:userId] ===== RETURNING USER DATA FOR MANAGER =====');
            console.log('[GET /users/:userId] User from database - suspicious:', user.suspicious, 'type:', typeof user.suspicious);
            const responseData = {
                id: user.id,
                utorid: user.utorid,
                name: user.name,
                email: user.email,
                birthday: user.birthday,
                role: user.role,
                points: user.points,
                createdAt: user.createdAt.toISOString(),
                lastLogin: user.lastLogin ? user.lastLogin.toISOString() : null,
                verified: user.verified,
                suspicious: user.suspicious,
                avatarUrl: user.avatarUrl,
                promotions: (availablePromotions || []).map(p => ({
                    id: p.id,
                    name: p.name,
                    minSpending: p.minSpending,
                    rate: p.rate,
                    points: p.points
                }))
            };
            console.log('[GET /users/:userId] Response data suspicious field:', responseData.suspicious);
            console.log('[GET /users/:userId] Full response data:', JSON.stringify(responseData, null, 2));
            return res.json(responseData);
        } else {
            console.log('[GET /users/:userId] ===== RETURNING USER DATA FOR CASHIER (NOT MANAGER) =====');
            console.log('[GET /users/:userId] User suspicious from DB:', user.suspicious);
            const availablePromotions = await getAvailablePromotions(userId);
            const cashierResponse = {
                id: user.id,
                utorid: user.utorid,
                name: user.name,
                points: user.points,
                verified: user.verified,
                promotions: (availablePromotions || []).map(p => ({
                    id: p.id,
                    name: p.name,
                    minSpending: p.minSpending,
                    rate: p.rate,
                    points: p.points
                }))
            };
            console.log('[GET /users/:userId] Cashier response (no suspicious field):', JSON.stringify(cashierResponse, null, 2));
            return res.json(cashierResponse);
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PATCH /users/:userId
app.patch('/users/:userId', requireAuth, async (req, res) => {
    try {
        console.log('[PATCH /users/:userId] Request received:', { userId: req.params.userId, body: req.body });
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser) {
            console.log('[PATCH /users/:userId] Unauthorized: no current user');
            return res.status(401).json({ error: 'Unauthorized' });
        }
        console.log('[PATCH /users/:userId] Current user:', { utorid: currentUser.utorid, role: currentUser.role });

        // Only manager and superuser can access this endpoint
        if (!hasRole(currentUser, 'manager')) {
            console.log('[PATCH /users/:userId] Forbidden: insufficient role');
            return res.status(403).json({ error: 'Forbidden' });
        }

        const userId = parseInt(req.params.userId);
        const user = await prisma.user.findUnique({ where: { id: userId } });

        if (!user) {
            console.log('[PATCH /users/:userId] User not found:', userId);
            return res.status(404).json({ error: 'User not found' });
        }
        console.log('[PATCH /users/:userId] Target user:', { id: user.id, utorid: user.utorid });

        // Check for empty payload
        if (!req.body || Object.keys(req.body).length === 0) {
            console.log('[PATCH /users/:userId] Empty payload');
            return res.status(400).json({ error: 'Empty payload' });
        }

        const { email, verified, suspicious, role } = req.body;
        console.log('[PATCH /users/:userId] Fields to update:', { email, verified, suspicious, role });

        const allowedFields = ['email', 'verified', 'suspicious', 'role'];
        const extraFields = Object.keys(req.body).filter(k => !allowedFields.includes(k));
        if (extraFields.length > 0) {
            console.log('[PATCH /users/:userId] Extra fields found:', extraFields);
            return res.status(400).json({ error: 'Extra fields not allowed' });
        }

        const updateData = {};
        if (email !== undefined && email !== null) {
            console.log('[PATCH /users/:userId] Validating email:', email);
            if (!validateEmail(email)) {
                console.log('[PATCH /users/:userId] Invalid email');
                return res.status(400).json({ error: 'Invalid email' });
            }
            updateData.email = email;
        }
        let parsedVerified = null;
        if (verified !== undefined) {
            console.log('[PATCH /users/:userId] Processing verified:', verified, 'type:', typeof verified);
            // Handle null explicitly - null means don't update this field
            if (verified === null) {
                console.log('[PATCH /users/:userId] verified is null, skipping');
                // Do nothing, skip this field
            } else {
                parsedVerified = parseBoolean(verified);
                console.log('[PATCH /users/:userId] parsedVerified:', parsedVerified, 'from:', verified);
                // Only reject if value cannot be parsed to a boolean
                if (parsedVerified === null) {
                    console.log('[PATCH /users/:userId] Invalid verified value');
                    return res.status(400).json({ error: 'Invalid verified value' });
                }
                // verified can only be set to true, not false
                if (parsedVerified !== true) {
                    console.log('[PATCH /users/:userId] verified can only be set to true');
                    return res.status(400).json({ error: 'Invalid verified value' });
                }
                updateData.verified = parsedVerified;
            }
        }
        let parsedSuspicious = null;
        if (suspicious !== undefined) {
            console.log('[PATCH /users/:userId] ===== SUSPICIOUS FIELD PROCESSING =====');
            console.log('[PATCH /users/:userId] Processing suspicious:', suspicious, 'type:', typeof suspicious);
            console.log('[PATCH /users/:userId] Current user suspicious status:', user.suspicious);
            console.log('[PATCH /users/:userId] Target user role:', user.role);

            // Handle null explicitly - null means don't update this field
            if (suspicious === null) {
                console.log('[PATCH /users/:userId] suspicious is null, skipping');
                // Do nothing, skip this field
            } else {
                parsedSuspicious = parseBoolean(suspicious);
                console.log('[PATCH /users/:userId] parsedSuspicious:', parsedSuspicious, 'from:', suspicious);
                // Only reject if value cannot be parsed to a boolean
                if (parsedSuspicious === null) {
                    console.log('[PATCH /users/:userId] Invalid suspicious value');
                    return res.status(400).json({ error: 'Invalid suspicious value' });
                }
                // parsedSuspicious is either true or false
                // Note: Any user can be marked as suspicious, but only suspicious cashiers' transactions require approval
                updateData.suspicious = parsedSuspicious;
                console.log('[PATCH /users/:userId] Added suspicious to updateData:', parsedSuspicious);
            }
        } else {
            console.log('[PATCH /users/:userId] suspicious field is undefined, not updating');
        }

        // CRITICAL: Prevent anyone from modifying superuser role
        if (user.role === 'superuser' && role !== undefined && role !== null && role !== 'superuser') {
            console.log('[PATCH /users/:userId] Attempted to modify superuser role - BLOCKED');
            return res.status(403).json({ error: 'Cannot modify superuser role' });
        }

        // Check role permissions - use updated suspicious value if being changed
        if (role !== undefined && role !== null) {
            console.log('[PATCH /users/:userId] Processing role:', role);
            const effectiveSuspicious = parsedSuspicious !== null ? parsedSuspicious : user.suspicious;

            // Only manager and superuser can update roles (already checked at endpoint level)

            if (currentUser.role === 'manager') {
                // Manager can only set role to 'regular' or 'cashier'
                if (role !== 'regular' && role !== 'cashier') {
                    console.log('[PATCH /users/:userId] Manager trying invalid role:', role);
                    // If trying to set to 'manager' or 'superuser', it's a permission issue (403)
                    // If trying to set to invalid value, it's still a permission issue (403) - manager can't set other roles
                    return res.status(403).json({ error: 'Forbidden' });
                }
                if (role === 'cashier' && effectiveSuspicious) {
                    console.log('[PATCH /users/:userId] Cannot promote suspicious user to cashier');
                    return res.status(403).json({ error: 'Cannot promote suspicious user' });
                }
            } else if (currentUser.role === 'superuser') {
                // Superuser can set any valid role
                const validRoles = ['regular', 'cashier', 'manager', 'superuser'];
                if (!validRoles.includes(role)) {
                    console.log('[PATCH /users/:userId] Superuser trying invalid role:', role);
                    // Invalid role value (not in valid list) - return 400
                    return res.status(400).json({ error: 'Invalid role' });
                }
                if (role === 'cashier' && effectiveSuspicious) {
                    console.log('[PATCH /users/:userId] Cannot promote suspicious user to cashier');
                    return res.status(403).json({ error: 'Cannot promote suspicious user' });
                }
            }
            updateData.role = role;
        }

        // Check if there's anything to update
        if (Object.keys(updateData).length === 0) {
            console.log('[PATCH /users/:userId] No valid fields to update');
            return res.status(400).json({ error: 'No valid fields to update' });
        }

        console.log('[PATCH /users/:userId] ===== FINAL UPDATE DATA =====');
        console.log('[PATCH /users/:userId] updateData:', JSON.stringify(updateData, null, 2));

        const updated = await prisma.user.update({
            where: { id: userId },
            data: updateData
        });

        console.log('[PATCH /users/:userId] ===== AFTER DATABASE UPDATE =====');
        console.log('[PATCH /users/:userId] Updated user suspicious:', updated.suspicious);
        console.log('[PATCH /users/:userId] Updated user verified:', updated.verified);
        console.log('[PATCH /users/:userId] Updated user role:', updated.role);

        const response = {
            id: updated.id,
            utorid: updated.utorid,
            name: updated.name
        };
        // Only include updated fields in response
        if (email !== undefined) {
            if (email !== null) {
                response.email = updated.email;
            }
        }
        if (verified !== undefined) {
            // Include verified in response if it was actually updated
            // Check if parsedVerified was not null (meaning a valid boolean value was provided)
            if (parsedVerified !== null) {
                response.verified = updated.verified;
                console.log('[PATCH /users/:userId] Adding verified to response:', updated.verified);
            }
        }
        if (suspicious !== undefined) {
            if (parsedSuspicious !== null) {
                response.suspicious = updated.suspicious;
                console.log('[PATCH /users/:userId] Adding suspicious to response:', updated.suspicious);
            }
        }
        if (role !== undefined) response.role = updated.role;

        console.log('[PATCH /users/:userId] Response:', response);
        res.json(response);
    } catch (error) {
        console.log('[PATCH /users/:userId] Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// POST /auth/tokens - Login
app.post('/auth/tokens', async (req, res) => {
    try {
        console.log('[POST /auth/tokens] Login attempt for:', req.body?.utorid);
        const { utorid, password } = req.body;

        if (!utorid || !password) {
            return res.status(400).json({ error: 'Missing credentials' });
        }

        const user = await prisma.user.findUnique({ where: { utorid } });
        if (!user || !user.password) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign({ utorid: user.utorid }, JWT_SECRET, { expiresIn: '7d' });
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);

        await prisma.user.update({
            where: { id: user.id },
            data: { lastLogin: new Date() }
        });

        console.log('[POST /auth/tokens] Login successful for:', utorid);
        res.json({
            token,
            expiresAt: expiresAt.toISOString()
        });
    } catch (error) {
        console.error('[POST /auth/tokens] Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// POST /auth/resets - Request password reset
app.post('/auth/resets', async (req, res) => {
    try {
        const { utorid } = req.body;
        const clientIp = req.ip || req.connection.remoteAddress;

        if (!utorid) {
            return res.status(400).json({ error: 'Missing utorid' });
        }

        const user = await prisma.user.findUnique({ where: { utorid } });

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Rate limiting - check AFTER finding user
        const now = Date.now();
        if (resetRateLimiter[clientIp] && now - resetRateLimiter[clientIp] < 60000) {
            return res.status(429).json({ error: 'Too many requests' });
        }
        resetRateLimiter[clientIp] = now;

        const resetToken = uuidv4();
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 1);

        await prisma.user.update({
            where: { id: user.id },
            data: {
                resetToken,
                resetTokenExpiry: expiresAt
            }
        });

        // Send email (if Resend is configured and user has email)
        let emailSent = false;
        if (resend && user.email) {
            try {
                const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;
                await resend.emails.send({
                    from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
                    to: user.email,
                    subject: 'XUBOOST - Password Reset',
                    html: `
                        <h2>Password Reset Request</h2>
                        <p>Hello ${user.name || user.utorid},</p>
                        <p>We received your password reset request. Please click the link below to reset your password:</p>
                        <p><a href="${resetUrl}" style="background-color: #1976d2; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Password</a></p>
                        <p>Or copy the following link to your browser:</p>
                        <p>${resetUrl}</p>
                        <p>This link will expire in 1 hour.</p>
                        <p>If you did not request a password reset, please ignore this email.</p>
                        <hr>
                        <p style="color: #666; font-size: 12px;">XUBOOST</p>
                    `
                });
                emailSent = true;
                console.log('[POST /auth/resets] Email sent to:', user.email);
            } catch (emailError) {
                console.error('[POST /auth/resets] Failed to send email:', emailError);
                // Email sending failure does not affect response, continue to return token
            }
        }

        res.status(202).json({
            expiresAt: expiresAt.toISOString(),
            resetToken: emailSent ? undefined : resetToken, // If email sent successfully, don't return token
            emailSent,
            email: emailSent ? user.email : undefined
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST /auth/resets/:resetToken - Reset password
app.post('/auth/resets/:resetToken', async (req, res) => {
    try {
        const { resetToken } = req.params;
        const { utorid, password } = req.body;

        if (!utorid || !password) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        if (!validatePassword(password)) {
            return res.status(400).json({ error: 'Invalid password' });
        }

        // First find user by reset token
        const userWithToken = await prisma.user.findFirst({
            where: { resetToken }
        });

        if (!userWithToken) {
            return res.status(404).json({ error: 'Invalid reset token' });
        }

        // Check if token expired
        if (userWithToken.resetTokenExpiry < new Date()) {
            return res.status(410).json({ error: 'Reset token expired' });
        }

        // Check if utorid matches
        if (userWithToken.utorid !== utorid) {
            return res.status(401).json({ error: 'Utorid mismatch' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await prisma.user.update({
            where: { id: userWithToken.id },
            data: {
                password: hashedPassword,
                resetToken: null,
                resetTokenExpiry: null
            }
        });

        res.json({ message: 'Password reset successful' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST /transactions - Create purchase or adjustment
app.post('/transactions', requireAuth, async (req, res) => {
    try {
        console.log('[POST /transactions] Request:', { type: req.body?.type, utorid: req.body?.utorid, auth: req.auth?.utorid });
        const currentUser = await getUserFromAuth(req.auth);
        const { utorid, type, spent, amount, relatedId, promotionIds, remark } = req.body;

        if (type === 'purchase') {
            console.log('[POST /transactions] Creating purchase transaction');
            if (!currentUser || !hasRole(currentUser, 'cashier')) {
                return res.status(403).json({ error: 'Forbidden' });
            }

            if (!utorid || spent === undefined) {
                return res.status(400).json({ error: 'Missing required fields' });
            }

            const parsedSpent = parseNumber(spent);
            if (parsedSpent === null || parsedSpent <= 0) {
                return res.status(400).json({ error: 'Invalid spent amount' });
            }

            const user = await prisma.user.findUnique({ where: { utorid } });
            if (!user) {
                return res.status(400).json({ error: 'User not found' });
            }

            let earnedPoints = Math.round(parsedSpent / 0.25);
            const appliedPromotions = [];
            const now = new Date();
            const promoList = Array.isArray(promotionIds) ? promotionIds : [];

            for (const promId of promoList) {
                const parsedPromoId = parseInteger(promId);
                if (parsedPromoId === null) {
                    return res.status(400).json({ error: 'Invalid promotion' });
                }

                const promo = await prisma.promotion.findUnique({ where: { id: parsedPromoId } });
                if (!promo) {
                    return res.status(400).json({ error: 'Invalid promotion' });
                }

                // Check if promotion is active
                if (promo.startTime > now || promo.endTime < now) {
                    return res.status(400).json({ error: 'Invalid promotion' });
                }

                if (promo.type === 'onetime') {
                    const used = await prisma.userPromotion.findUnique({
                        where: {
                            userId_promotionId: { userId: user.id, promotionId: parsedPromoId }
                        }
                    });
                    if (used) {
                        return res.status(400).json({ error: 'Promotion already used' });
                    }
                }

                if (promo.minSpending !== null && promo.minSpending !== undefined && parsedSpent < promo.minSpending) {
                    return res.status(400).json({ error: 'Minimum spending not met' });
                }


                if (promo.rate) {
                    // rate represents points per dollar (e.g., 0.01 stored means 1 point per dollar)
                    // To get points: multiply spent by rate, but rate is stored as decimal (0.01 = 1 point/dollar)
                    // So we multiply by 100 to convert the decimal rate to actual points per dollar
                    const ratePoints = Math.round(parsedSpent * promo.rate * 100);
                    console.log('[POST /transactions] Applying rate promo:', { promoId: parsedPromoId, spent: parsedSpent, rate: promo.rate, ratePoints });
                    earnedPoints += ratePoints;
                }
                if (promo.points) {
                    console.log('[POST /transactions] Applying points promo:', { promoId: parsedPromoId, bonusPoints: promo.points });
                    earnedPoints += promo.points;
                }

                appliedPromotions.push(parsedPromoId);
                console.log('[POST /transactions] After applying promo:', { promoId: parsedPromoId, totalEarnedPoints: earnedPoints });

                if (promo.type === 'onetime') {
                    await prisma.userPromotion.create({
                        data: { userId: user.id, promotionId: parsedPromoId }
                    });
                }
            }

            console.log('[POST /transactions] Final earned points:', { earnedPoints, suspicious: currentUser.suspicious, userId: user.id, userPoints: user.points });

            const transaction = await prisma.transaction.create({
                data: {
                    userId: user.id,
                    type: 'purchase',
                    amount: currentUser.suspicious ? 0 : earnedPoints,
                    spent: parsedSpent,
                    earned: currentUser.suspicious ? 0 : earnedPoints,
                    promotionIds: JSON.stringify(appliedPromotions),
                    suspicious: currentUser.suspicious,
                    remark: remark || '',
                    createdBy: currentUser.utorid
                }
            });

            if (!currentUser.suspicious) {
                await prisma.user.update({
                    where: { id: user.id },
                    data: { points: { increment: earnedPoints } }
                });
                console.log('[POST /transactions] Points awarded:', { userId: user.id, points: earnedPoints });
            } else {
                console.log('[POST /transactions] Cashier is suspicious, points not awarded');
            }

            console.log('[POST /transactions] Purchase transaction created:', { id: transaction.id, amount: transaction.amount, earned: transaction.earned, suspicious: transaction.suspicious });
            res.status(201).json({
                id: transaction.id,
                utorid: user.utorid,
                type: 'purchase',
                spent: transaction.spent,
                earned: transaction.earned,
                remark: transaction.remark || '',
                promotionIds: appliedPromotions || [],
                createdBy: currentUser.utorid
            });
        } else if (type === 'adjustment') {
            if (!currentUser || !hasRole(currentUser, 'manager')) {
                return res.status(403).json({ error: 'Forbidden' });
            }

            if (!utorid || amount === undefined || relatedId === undefined) {
                return res.status(400).json({ error: 'Missing required fields' });
            }

            const parsedAmount = parseInteger(amount);
            if (parsedAmount === null) {
                return res.status(400).json({ error: 'Invalid amount' });
            }

            const parsedRelatedId = parseInteger(relatedId);
            if (parsedRelatedId === null) {
                return res.status(400).json({ error: 'Invalid relatedId' });
            }

            const user = await prisma.user.findUnique({ where: { utorid } });
            if (!user) {
                return res.status(400).json({ error: 'User not found' });
            }

            const relatedTransaction = await prisma.transaction.findUnique({
                where: { id: parsedRelatedId }
            });
            if (!relatedTransaction) {
                return res.status(404).json({ error: 'Related transaction not found' });
            }

            const normalizedPromotions = Array.isArray(promotionIds)
                ? promotionIds.map(id => parseInteger(id))
                : [];

            if (Array.isArray(promotionIds) && normalizedPromotions.some(id => id === null)) {
                return res.status(400).json({ error: 'Invalid promotion IDs' });
            }
            const safePromotionIds = Array.isArray(promotionIds) ? normalizedPromotions : [];

            const transaction = await prisma.transaction.create({
                data: {
                    userId: user.id,
                    type: 'adjustment',
                    amount: parsedAmount,
                    relatedId: parsedRelatedId,
                    promotionIds: JSON.stringify(safePromotionIds),
                    remark: remark || '',
                    createdBy: currentUser.utorid
                }
            });

            await prisma.user.update({
                where: { id: user.id },
                data: { points: { increment: parsedAmount } }
            });

            res.status(201).json({
                id: transaction.id,
                utorid: user.utorid,
                amount: transaction.amount,
                type: 'adjustment',
                relatedId: transaction.relatedId,
                remark: transaction.remark,
                promotionIds: safePromotionIds,
                createdBy: currentUser.utorid
            });
        } else {
            return res.status(400).json({ error: 'Invalid transaction type' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /transactions - List transactions
app.get('/transactions', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser || !hasRole(currentUser, 'manager')) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        const { name, createdBy, suspicious, promotionId, type, relatedId, amount, operator, page = 1, limit = 10 } = req.query;

        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);

        const where = {};

        if (name) {
            const users = await prisma.user.findMany({
                where: {
                    OR: [
                        { utorid: { contains: name } },
                        { name: { contains: name } }
                    ]
                }
            });
            if (users.length > 0) {
                where.userId = { in: users.map(u => u.id) };
            } else {
                return res.json({ count: 0, results: [] });
            }
        }

        if (createdBy) where.createdBy = createdBy;
        if (suspicious !== undefined) where.suspicious = suspicious === 'true';
        if (type) where.type = type;
        if (relatedId !== undefined) where.relatedId = parseInt(relatedId);
        if (amount !== undefined && operator) {
            const amountNum = parseInt(amount);
            if (operator === 'gte') where.amount = { gte: amountNum };
            if (operator === 'lte') where.amount = { lte: amountNum };
        }
        if (promotionId) {
            const allTransactions = await prisma.transaction.findMany();
            const filtered = allTransactions.filter(t => {
                const ids = safeParseJsonArray(t.promotionIds);
                return ids.includes(parseInt(promotionId));
            });
            if (filtered.length > 0) {
                where.id = { in: filtered.map(t => t.id) };
            } else {
                return res.json({ count: 0, results: [] });
            }
        }

        const count = await prisma.transaction.count({ where });
        const transactions = await prisma.transaction.findMany({
            where,
            skip: (pageNum - 1) * limitNum,
            take: limitNum,
            include: { user: true }
        });

        const results = transactions.map(t => {
            const result = {
                id: t.id,
                utorid: t.user.utorid,
                amount: t.amount,
                type: t.type,
                promotionIds: safeParseJsonArray(t.promotionIds),
                remark: t.remark,
                createdBy: t.createdBy
            };

            if (t.type === 'purchase') {
                result.spent = t.spent;
                result.suspicious = t.suspicious;
            } else if (t.type === 'redemption') {
                result.relatedId = t.relatedId;
                result.redeemed = t.redeemed;
            } else if (t.type === 'adjustment') {
                result.relatedId = t.relatedId;
                result.suspicious = t.suspicious;
            } else if (t.type === 'transfer' || t.type === 'event') {
                result.relatedId = t.relatedId;
            }

            return result;
        });

        res.json({ count, results });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /transactions/:transactionId
app.get('/transactions/:transactionId', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const transactionId = parseInt(req.params.transactionId);
        const transaction = await prisma.transaction.findUnique({
            where: { id: transactionId },
            include: { user: true }
        });

        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found' });
        }

        // Allow Cashier to view redemption transactions (they need to process them)
        // Manager can view all transactions
        if (!hasRole(currentUser, 'manager')) {
            if (transaction.type !== 'redemption') {
                return res.status(403).json({ error: 'Forbidden' });
            }
        }

        const result = {
            id: transaction.id,
            utorid: transaction.user.utorid,
            type: transaction.type,
            amount: transaction.amount,
            promotionIds: safeParseJsonArray(transaction.promotionIds),
            remark: transaction.remark,
            createdBy: transaction.createdBy
        };

        if (transaction.type === 'purchase') {
            result.spent = transaction.spent;
            result.suspicious = transaction.suspicious;
        } else if (transaction.type === 'adjustment') {
            result.relatedId = transaction.relatedId;
            result.suspicious = transaction.suspicious;
        } else if (transaction.type === 'redemption') {
            result.redeemed = transaction.redeemed;
            result.processedBy = transaction.processedBy;
            result.processed = transaction.processed;
        }

        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PATCH /transactions/:transactionId/suspicious
app.patch('/transactions/:transactionId/suspicious', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser || !hasRole(currentUser, 'manager')) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        const transactionId = parseInt(req.params.transactionId);
        const { suspicious } = req.body;
        const parsedSuspicious = parseBoolean(suspicious);

        if (parsedSuspicious === null) {
            return res.status(400).json({ error: 'Invalid suspicious value' });
        }

        const transaction = await prisma.transaction.findUnique({
            where: { id: transactionId },
            include: { user: true }
        });

        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found' });
        }

        // Update points based on suspicious flag change
        if (transaction.suspicious === false && parsedSuspicious === true) {
            // Marking as suspicious - deduct points
            if (transaction.type === 'purchase' || transaction.type === 'adjustment') {
                await prisma.user.update({
                    where: { id: transaction.userId },
                    data: { points: { decrement: transaction.amount } }
                });
            }
        } else if (transaction.suspicious === true && parsedSuspicious === false) {
            // Clearing suspicious flag - add points
            if (transaction.type === 'purchase' || transaction.type === 'adjustment') {
                await prisma.user.update({
                    where: { id: transaction.userId },
                    data: { points: { increment: transaction.amount } }
                });
            }
        }

        const updated = await prisma.transaction.update({
            where: { id: transactionId },
            data: { suspicious: parsedSuspicious }
        });

        res.json({
            id: updated.id,
            utorid: transaction.user.utorid,
            type: updated.type,
            spent: updated.spent,
            amount: updated.amount,
            promotionIds: safeParseJsonArray(updated.promotionIds),
            suspicious: updated.suspicious,
            remark: updated.remark,
            createdBy: updated.createdBy
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST /users/me/transactions - Create redemption
app.post('/users/me/transactions', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { type, amount, remark } = req.body;

        // Validate fields first (400 errors) before permission checks (403 errors)
        if (type !== 'redemption') {
            return res.status(400).json({ error: 'Invalid type' });
        }

        const parsedAmount = parseInteger(amount);
        if (parsedAmount === null || parsedAmount <= 0) {
            return res.status(400).json({ error: 'Invalid amount' });
        }

        // Check balance BEFORE verification check
        // This ensures 400 is returned for insufficient points before 403 for unverified
        if (currentUser.points < parsedAmount) {
            return res.status(400).json({ error: 'Insufficient points' });
        }

        // Check verification status AFTER field and balance validation
        // Prisma returns boolean value, but handle edge cases
        if (currentUser.verified !== true) {
            return res.status(403).json({ error: 'User not verified' });
        }

        const transaction = await prisma.transaction.create({
            data: {
                userId: currentUser.id,
                type: 'redemption',
                amount: -parsedAmount,
                redeemed: parsedAmount,
                promotionIds: '[]',
                processed: false,
                remark: remark || '',
                createdBy: currentUser.utorid
            }
        });

        res.status(201).json({
            id: transaction.id,
            utorid: currentUser.utorid,
            type: 'redemption',
            processedBy: null,
            amount: parsedAmount,
            remark: transaction.remark,
            createdBy: currentUser.utorid
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST /users/:userId/transactions - Transfer points
app.post('/users/:userId/transactions', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { type, amount, remark } = req.body;

        if (type !== 'transfer') {
            return res.status(400).json({ error: 'Invalid type' });
        }

        const parsedAmount = parseInteger(amount);
        if (parsedAmount === null || parsedAmount <= 0) {
            return res.status(400).json({ error: 'Invalid amount' });
        }

        if (currentUser.points < parsedAmount) {
            return res.status(400).json({ error: 'Insufficient points' });
        }

        // Support both numeric ID and utorid
        let recipient;
        const userIdParam = req.params.userId;

        // Check if it's a numeric ID
        if (/^\d+$/.test(userIdParam)) {
            const recipientId = parseInt(userIdParam);
            recipient = await prisma.user.findUnique({ where: { id: recipientId } });
        } else {
            // Treat as utorid
            recipient = await prisma.user.findUnique({ where: { utorid: userIdParam } });
        }

        if (!recipient) {
            return res.status(404).json({ error: 'Recipient not found' });
        }

        // Prevent self-transfer
        if (currentUser.id === recipient.id) {
            return res.status(400).json({ error: 'Cannot transfer to yourself' });
        }

        const recipientId = recipient.id;

        // Create two transactions
        const senderTransaction = await prisma.transaction.create({
            data: {
                userId: currentUser.id,
                type: 'transfer',
                amount: -parsedAmount,
                relatedId: recipientId,
                promotionIds: '[]',
                remark: remark || '',
                createdBy: currentUser.utorid
            }
        });

        await prisma.transaction.create({
            data: {
                userId: recipientId,
                type: 'transfer',
                amount: parsedAmount,
                relatedId: currentUser.id,
                promotionIds: '[]',
                remark: remark || '',
                createdBy: currentUser.utorid
            }
        });

        // Update points
        await prisma.user.update({
            where: { id: currentUser.id },
            data: { points: { decrement: parsedAmount } }
        });

        await prisma.user.update({
            where: { id: recipientId },
            data: { points: { increment: parsedAmount } }
        });

        res.status(201).json({
            id: senderTransaction.id,
            sender: currentUser.utorid,
            recipient: recipient.utorid,
            type: 'transfer',
            sent: parsedAmount,
            remark: remark || '',
            createdBy: currentUser.utorid
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /users/me/transactions - Get my transactions
app.get('/users/me/transactions', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        const { type, relatedId, promotionId, amount, operator, page = 1, limit = 10 } = req.query;

        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);

        const where = { userId: currentUser.id };

        if (type) where.type = type;
        if (relatedId !== undefined) where.relatedId = parseInt(relatedId);
        if (amount !== undefined && operator) {
            const amountNum = parseInt(amount);
            if (operator === 'gte') where.amount = { gte: amountNum };
            if (operator === 'lte') where.amount = { lte: amountNum };
        }

        let transactions = await prisma.transaction.findMany({
            where,
            skip: (pageNum - 1) * limitNum,
            take: limitNum
        });

        if (promotionId) {
            transactions = transactions.filter(t => {
                const ids = safeParseJsonArray(t.promotionIds);
                return ids.includes(parseInt(promotionId));
            });
        }

        const count = await prisma.transaction.count({ where });

        const results = transactions.map(t => {
            const result = {
                id: t.id,
                type: t.type,
                amount: t.amount,
                promotionIds: JSON.parse(t.promotionIds),
                remark: t.remark,
                createdBy: t.createdBy
            };

            if (t.type === 'purchase') {
                result.spent = t.spent;
            } else if (t.type === 'adjustment' || t.type === 'transfer') {
                result.relatedId = t.relatedId;
            }

            return result;
        });

        res.json({ count, results });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PATCH /transactions/:transactionId/processed
app.patch('/transactions/:transactionId/processed', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser || !hasRole(currentUser, 'cashier')) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        const transactionId = parseInt(req.params.transactionId);
        const { processed } = req.body;
        const parsedProcessed = parseBoolean(processed);

        if (parsedProcessed !== true) {
            return res.status(400).json({ error: 'Invalid value for processed' });
        }

        const transaction = await prisma.transaction.findUnique({
            where: { id: transactionId },
            include: { user: true }
        });

        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found' });
        }

        if (transaction.type !== 'redemption') {
            return res.status(400).json({ error: 'Not a redemption transaction' });
        }

        if (transaction.processed) {
            return res.status(400).json({ error: 'Already processed' });
        }

        const updated = await prisma.transaction.update({
            where: { id: transactionId },
            data: {
                processed: true,
                processedBy: currentUser.utorid,
                relatedId: currentUser.id
            }
        });

        // Deduct points
        await prisma.user.update({
            where: { id: transaction.userId },
            data: { points: { decrement: transaction.redeemed } }
        });

        res.json({
            id: updated.id,
            utorid: transaction.user.utorid,
            type: 'redemption',
            processedBy: updated.processedBy,
            redeemed: updated.redeemed,
            remark: updated.remark,
            createdBy: updated.createdBy
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST /events - Create event
app.post('/events', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser || !hasRole(currentUser, 'manager')) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        // Check for empty payload
        if (!req.body || Object.keys(req.body).length === 0) {
            return res.status(400).json({ error: 'Empty payload' });
        }

        const { name, description, location, startTime, endTime, capacity, points } = req.body;

        if (!name || !description || !location || !startTime || !endTime || points === undefined) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        let start, end;
        try {
            start = new Date(startTime);
            end = new Date(endTime);
        } catch (e) {
            return res.status(400).json({ error: 'Invalid date format' });
        }

        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            return res.status(400).json({ error: 'Invalid date format' });
        }

        const now = new Date();

        if (start < now) {
            return res.status(400).json({ error: 'Start time cannot be in the past' });
        }

        if (end <= start) {
            return res.status(400).json({ error: 'End time must be after start time' });
        }

        let parsedCapacity = null;
        if (Object.prototype.hasOwnProperty.call(req.body, 'capacity')) {
            if (capacity !== null) {
                const numericCapacity = parseInteger(capacity);
                if (numericCapacity === null || numericCapacity <= 0) {
                    return res.status(400).json({ error: 'Invalid capacity' });
                }
                parsedCapacity = numericCapacity;
            }
        }

        const parsedPoints = parseInteger(points);
        if (parsedPoints === null || parsedPoints <= 0) {
            return res.status(400).json({ error: 'Invalid points' });
        }

        const event = await prisma.event.create({
            data: {
                name,
                description,
                location,
                startTime: start,
                endTime: end,
                capacity: parsedCapacity,
                pointsAllocated: parsedPoints,
                pointsRemain: parsedPoints,
                published: false
            }
        });

        res.status(201).json({
            id: event.id,
            name: event.name,
            description: event.description,
            location: event.location,
            startTime: event.startTime.toISOString(),
            endTime: event.endTime.toISOString(),
            capacity: event.capacity,
            pointsRemain: event.pointsRemain,
            pointsAwarded: event.pointsAwarded,
            published: event.published,
            organizers: [],
            guests: []
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /events - List events
app.get('/events', optionalAuth, async (req, res) => {
    try {
        console.log('[GET /events] Request:', { query: req.query, auth: req.auth?.utorid });
        let currentUser = null;
        if (req.auth) {
            currentUser = await getUserFromAuth(req.auth);
            console.log('[GET /events] Current user:', { utorid: currentUser?.utorid, role: currentUser?.role });
        }

        const { name, location, started, ended, showFull, published, page = 1, limit = 10 } = req.query;

        if (started !== undefined && ended !== undefined) {
            return res.status(400).json({ error: 'Cannot specify both started and ended' });
        }

        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);

        // Validate pagination parameters
        if (isNaN(pageNum) || pageNum < 1) {
            return res.status(400).json({ error: 'Invalid page parameter' });
        }
        if (isNaN(limitNum) || limitNum < 1) {
            return res.status(400).json({ error: 'Invalid limit parameter' });
        }

        const where = {};
        const now = new Date();

        if (name) where.name = { contains: name };
        if (location) where.location = { contains: location };
        if (started === 'true') where.startTime = { lte: now };
        if (started === 'false') where.startTime = { gt: now };
        if (ended === 'true') where.endTime = { lte: now };
        if (ended === 'false') where.endTime = { gt: now };

        const isManager = currentUser && hasRole(currentUser, 'manager');
        const isSuperuser = currentUser && currentUser.role === 'superuser';
        console.log('[GET /events] Permissions:', { isManager, isSuperuser });

        // For managers/superusers, only filter by published if explicitly specified
        // For regular users, always filter to published events only
        if (published !== undefined && (isManager || isSuperuser)) {
            console.log('[GET /events] Filtering by published (manager/superuser):', published);
            where.published = published === 'true';
        } else if (!isManager && !isSuperuser && currentUser) {
            // Regular authenticated users can only see published events
            console.log('[GET /events] Filtering published=true (regular user)');
            where.published = true;
        } else if (!currentUser) {
            // Unauthenticated users can only see published events
            console.log('[GET /events] Filtering published=true (unauthenticated)');
            where.published = true;
        } else {
            // Manager/superuser without published parameter - show all
            console.log('[GET /events] No published filter (manager/superuser, no param)');
        }
        console.log('[GET /events] Where clause:', where);

        let allEvents = await prisma.event.findMany({
            where,
            include: {
                guests: true,
                organizers: {
                    include: { user: true }
                }
            }
        });

        // isManager already determined above

        // For non-managers, hide full events unless explicitly requested
        // But only apply this filter if showFull is explicitly 'false' or not provided
        let filteredEvents = allEvents;
        if (!isManager && !isSuperuser) {
            const showFullValue = showFull === 'true';
            console.log('[GET /events] Filtering full events:', { showFullValue });
            if (!showFullValue) {
                filteredEvents = allEvents.filter(e => {
                    if (e.capacity === null) return true;
                    return e.guests.length < e.capacity;
                });
                console.log('[GET /events] After filtering:', { before: allEvents.length, after: filteredEvents.length });
            }
        }

        const count = filteredEvents.length;
        const events = filteredEvents.slice((pageNum - 1) * limitNum, pageNum * limitNum);
        console.log('[GET /events] Pagination:', { count, pageNum, limitNum, eventsReturned: events.length });


        const results = events.map(e => {
            const result = {
                id: e.id,
                name: e.name,
                location: e.location,
                startTime: e.startTime.toISOString(),
                endTime: e.endTime.toISOString(),
                capacity: e.capacity,
                numGuests: e.guests.length
            };

            // Always include organizers info (for checking if user is an organizer)
            // Return even if empty array, so frontend can check
            result.organizers = (e.organizers || []).map(o => ({
                id: o.user.id,
                utorid: o.user.utorid,
                name: o.user.name
            }));

            if (isManager || isSuperuser) {
                result.pointsRemain = e.pointsRemain;
                result.pointsAwarded = e.pointsAwarded;
                result.published = e.published;
            }

            return result;
        });

        res.json({ count, results });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /events/:eventId
app.get('/events/:eventId', requireAuth, async (req, res) => {
    try {
        console.log('[GET /events/:eventId] Request:', req.params.eventId);
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser) {
            console.log('[GET /events/:eventId] Unauthorized');
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const eventId = parseInt(req.params.eventId);
        console.log('[GET /events/:eventId] User:', { utorid: currentUser.utorid, role: currentUser.role });

        const event = await prisma.event.findUnique({
            where: { id: eventId },
            include: {
                organizers: {
                    include: { user: true }
                },
                guests: {
                    include: { user: true }
                }
            }
        });

        if (!event) {
            console.log('[GET /events/:eventId] Event not found:', eventId);
            return res.status(404).json({ error: 'Event not found' });
        }

        const isOrganizer = event.organizers.some(o => o.userId === currentUser.id);
        const isManager = hasRole(currentUser, 'manager');
        const isSuperuser = currentUser.role === 'superuser';
        console.log('[GET /events/:eventId] Event:', { id: event.id, published: event.published, isOrganizer, isManager, isSuperuser });

        if (!event.published && !isManager && !isSuperuser && !isOrganizer) {
            console.log('[GET /events/:eventId] Event not published');
            return res.status(404).json({ error: 'Event not found' });
        }

        const organizersList = event.organizers.map(o => ({
            id: o.user.id,
            utorid: o.user.utorid,
            name: o.user.name
        }));

        if (isManager || isSuperuser || isOrganizer) {
            const guestsList = event.guests.map(g => ({
                id: g.user.id,
                utorid: g.user.utorid,
                name: g.user.name
            }));

            res.json({
                id: event.id,
                name: event.name,
                description: event.description,
                location: event.location,
                startTime: event.startTime.toISOString(),
                endTime: event.endTime.toISOString(),
                capacity: event.capacity,
                pointsRemain: event.pointsRemain,
                pointsAwarded: event.pointsAwarded,
                published: event.published,
                organizers: organizersList,
                guests: guestsList
            });
        } else {
            res.json({
                id: event.id,
                name: event.name,
                description: event.description,
                location: event.location,
                startTime: event.startTime.toISOString(),
                endTime: event.endTime.toISOString(),
                capacity: event.capacity,
                organizers: organizersList,
                numGuests: event.guests.length
            });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PATCH /events/:eventId
app.patch('/events/:eventId', requireAuth, async (req, res) => {
    try {
        console.log('[PATCH /events/:eventId] Request:', { eventId: req.params.eventId, body: req.body });
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        const eventId = parseInt(req.params.eventId);

        const event = await prisma.event.findUnique({
            where: { id: eventId },
            include: { organizers: true, guests: true }
        });

        if (!event) {
            console.log('[PATCH /events/:eventId] Event not found:', eventId);
            return res.status(404).json({ error: 'Event not found' });
        }

        const isOrganizer = event.organizers.some(o => o.userId === currentUser.id);
        const isManager = hasRole(currentUser, 'manager');
        console.log('[PATCH /events/:eventId] User:', { utorid: currentUser.utorid, role: currentUser.role, isOrganizer, isManager });

        if (!isManager && !isOrganizer) {
            console.log('[PATCH /events/:eventId] Forbidden: not manager or organizer');
            return res.status(403).json({ error: 'Forbidden' });
        }

        // Check for empty payload
        if (!req.body || Object.keys(req.body).length === 0) {
            console.log('[PATCH /events/:eventId] Empty payload');
            return res.status(400).json({ error: 'Empty payload' });
        }

        const { name, description, location, startTime, endTime, capacity, points, published } = req.body;
        const updateData = {};
        const now = new Date();
        const hasCapacityField = Object.prototype.hasOwnProperty.call(req.body, 'capacity');

        // Only managers can update points and published - check permissions first
        if (points !== undefined && !isManager) {
            return res.status(403).json({ error: 'Only managers can update points' });
        }
        if (published !== undefined && !isManager) {
            return res.status(403).json({ error: 'Only managers can publish events' });
        }

        let parsedCapacity = null;
        if (hasCapacityField) {
            console.log('[PATCH /events/:eventId] Processing capacity:', capacity);
            if (capacity !== null) {
                const numericCapacity = parseInteger(capacity);
                if (numericCapacity === null || numericCapacity <= 0) {
                    console.log('[PATCH /events/:eventId] Invalid capacity');
                    return res.status(400).json({ error: 'Invalid capacity' });
                }
                parsedCapacity = numericCapacity;
            }
        }
        let parsedPublished = null;
        if (published !== undefined && published !== null) {
            console.log('[PATCH /events/:eventId] Processing published:', published);
            parsedPublished = parseBoolean(published);
            if (parsedPublished === null) {
                console.log('[PATCH /events/:eventId] Invalid published value');
                return res.status(400).json({ error: 'Invalid published value' });
            }
        }

        // Validate time updates - only if non-null values provided
        if ((startTime !== undefined && startTime !== null) || (endTime !== undefined && endTime !== null)) {
            console.log('[PATCH /events/:eventId] Time update:', { startTime, endTime, eventStartTime: event.startTime, now });
            const newStart = startTime !== undefined && startTime !== null ? new Date(startTime) : event.startTime;
            const newEnd = endTime !== undefined && endTime !== null ? new Date(endTime) : event.endTime;

            // Only check if start time is in past if actually updating it (and not null)
            if (startTime !== undefined && startTime !== null && newStart < now) {
                console.log('[PATCH /events/:eventId] Start time in past');
                return res.status(400).json({ error: 'Start time cannot be in the past' });
            }

            if (newEnd <= newStart) {
                console.log('[PATCH /events/:eventId] End time before start time');
                return res.status(400).json({ error: 'End time must be after start time' });
            }

            if (startTime !== undefined && startTime !== null) updateData.startTime = newStart;
            if (endTime !== undefined && endTime !== null) {
                if (event.endTime < now) {
                    console.log('[PATCH /events/:eventId] Cannot update end time after event ended');
                    return res.status(400).json({ error: 'Cannot update end time after event has ended' });
                }
                updateData.endTime = newEnd;
            }
        }

        // Check if we can still update certain fields
        // Fields that cannot be updated after event has started: name, description, location, capacity
        // startTime can only be updated if event has not started yet
        if (event.startTime < now) {
            console.log('[PATCH /events/:eventId] Event has started, checking restricted fields');
            // Event has started - only check if actually updating these fields (not null)
            if ((name !== undefined && name !== null) ||
                (description !== undefined && description !== null) ||
                (location !== undefined && location !== null) ||
                (hasCapacityField && capacity !== null) ||
                (startTime !== undefined && startTime !== null)) {
                console.log('[PATCH /events/:eventId] Cannot update fields after event started');
                return res.status(400).json({ error: 'Cannot update these fields after event has started' });
            }
        }

        // Fields that cannot be updated after event has started (except endTime and points for managers)
        // For points and published, they CAN be updated even after event started (only by managers, already checked)

        if (name !== undefined && name !== null) updateData.name = name;
        if (description !== undefined && description !== null) updateData.description = description;
        if (location !== undefined && location !== null) updateData.location = location;

        if (hasCapacityField && capacity !== null) {
            // Cannot change from limited to unlimited
            if (event.capacity !== null && parsedCapacity === null) {
                return res.status(400).json({ error: 'Cannot change capacity to unlimited' });
            }
            if (parsedCapacity !== null && parsedCapacity < event.guests.length) {
                return res.status(400).json({ error: 'Capacity cannot be less than current guests' });
            }
            updateData.capacity = parsedCapacity;
        }

        let parsedPoints = null;
        if (points !== undefined && points !== null) {
            parsedPoints = parseInteger(points);
            console.log('[PATCH /events/:eventId] Updating points:', { points, parsedPoints, currentPointsAllocated: event.pointsAllocated, pointsAwarded: event.pointsAwarded });
            // Allow points to be 0 or positive integer
            if (parsedPoints === null || parsedPoints < 0) {
                return res.status(400).json({ error: 'Invalid points' });
            }
            // Allow points to be 0 if no points have been awarded yet
            const newRemain = parsedPoints - event.pointsAwarded;
            if (newRemain < 0) {
                return res.status(400).json({ error: 'Cannot reduce points below awarded amount' });
            }
            // Always update points (even if same value) to return success
            updateData.pointsAllocated = parsedPoints;
            updateData.pointsRemain = newRemain;
        }

        if (published !== undefined) {
            if (parsedPublished !== null) {
                if (parsedPublished !== true) {
                    return res.status(400).json({ error: 'Cannot unpublish event' });
                }
                console.log('[PATCH /events/:eventId] Publishing event:', { published: parsedPublished, currentPublished: event.published });
                // Always set to true (even if already published) to return success
                updateData.published = true;
            }
        }

        // Check if there's anything to update
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ error: 'No valid fields to update' });
        }

        const updated = await prisma.event.update({
            where: { id: eventId },
            data: updateData
        });

        const response = {
            id: updated.id,
            name: updated.name,
            location: updated.location
        };

        if (published !== undefined) response.published = updated.published;
        if (startTime !== undefined) response.startTime = updated.startTime.toISOString();
        if (endTime !== undefined) response.endTime = updated.endTime.toISOString();
        if (hasCapacityField) response.capacity = updated.capacity;
        if (points !== undefined) response.pointsRemain = updated.pointsRemain;

        console.log('[PATCH /events/:eventId] Response:', response);
        res.json(response);
    } catch (error) {
        console.log('[PATCH /events/:eventId] Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// DELETE /events/:eventId
app.delete('/events/:eventId', requireAuth, async (req, res) => {
    try {
        console.log('[DELETE /events/:eventId] Request:', req.params.eventId);
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser || !hasRole(currentUser, 'manager')) {
            console.log('[DELETE /events/:eventId] Forbidden');
            return res.status(403).json({ error: 'Forbidden' });
        }

        const eventId = parseInt(req.params.eventId);
        const event = await prisma.event.findUnique({ where: { id: eventId } });

        if (!event) {
            console.log('[DELETE /events/:eventId] Event not found:', eventId);
            return res.status(404).json({ error: 'Event not found' });
        }

        console.log('[DELETE /events/:eventId] Event:', { id: event.id, published: event.published, type: typeof event.published });
        // Check if event is published - must return 400, not 200
        // Handle boolean values from database (SQLite stores boolean as integer 0/1)
        // Use parseBoolean to ensure correct parsing
        const isPublished = parseBoolean(event.published);
        console.log('[DELETE /events/:eventId] Parsed published:', isPublished);
        if (isPublished === true) {
            console.log('[DELETE /events/:eventId] Cannot delete published event');
            return res.status(400).json({ error: 'Cannot delete published event' });
        }

        await prisma.event.delete({ where: { id: eventId } });
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST /events/:eventId/organizers
app.post('/events/:eventId/organizers', requireAuth, async (req, res) => {
    try {
        console.log('[POST /events/:eventId/organizers] Request:', { eventId: req.params.eventId, body: req.body });
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser || !hasRole(currentUser, 'manager')) {
            console.log('[POST /events/:eventId/organizers] Forbidden');
            return res.status(403).json({ error: 'Forbidden' });
        }

        const eventId = parseInt(req.params.eventId);
        const { utorid } = req.body;

        if (!utorid) {
            console.log('[POST /events/:eventId/organizers] Missing utorid');
            return res.status(400).json({ error: 'Missing utorid' });
        }

        const event = await prisma.event.findUnique({
            where: { id: eventId },
            include: { organizers: { include: { user: true } }, guests: true }
        });

        if (!event) {
            console.log('[POST /events/:eventId/organizers] Event not found:', eventId);
            return res.status(404).json({ error: 'Event not found' });
        }
        console.log('[POST /events/:eventId/organizers] Event found, checking user...');

        if (event.endTime < new Date()) {
            return res.status(410).json({ error: 'Event has ended' });
        }

        const user = await prisma.user.findUnique({ where: { utorid } });
        if (!user) {
            console.log('[POST /events/:eventId/organizers] User not found:', utorid);
            return res.status(404).json({ error: 'User not found' });
        }
        console.log('[POST /events/:eventId/organizers] User found:', { id: user.id, utorid: user.utorid });

        // Check if user is already an organizer
        if (event.organizers.some(o => o.userId === user.id)) {
            console.log('[POST /events/:eventId/organizers] User is already an organizer');
            return res.status(400).json({ error: 'User is already an organizer' });
        }

        // Check if user is a guest - must remove as guest first
        const isGuest = event.guests.some(g => g.userId === user.id);
        console.log('[POST /events/:eventId/organizers] Checking guest status:', { userId: user.id, eventGuests: event.guests.map(g => g.userId), isGuest });
        if (isGuest) {
            console.log('[POST /events/:eventId/organizers] User is already a guest');
            return res.status(400).json({ error: 'User is already a guest' });
        }

        try {
            await prisma.eventOrganizer.create({
                data: {
                    eventId,
                    userId: user.id
                }
            });
        } catch (error) {
            if (error.code === 'P2002') {
                return res.status(400).json({ error: 'User already registered as organizer' });
            }
            throw error;
        }

        const updatedEvent = await prisma.event.findUnique({
            where: { id: eventId },
            include: { organizers: { include: { user: true } } }
        });

        res.status(201).json({
            id: updatedEvent.id,
            name: updatedEvent.name,
            location: updatedEvent.location,
            organizers: updatedEvent.organizers.map(o => ({
                id: o.user.id,
                utorid: o.user.utorid,
                name: o.user.name
            }))
        });
    } catch (error) {
        if (error.code === 'P2002') {
            return res.status(400).json({ error: 'User already registered as organizer' });
        }
        res.status(500).json({ error: error.message });
    }
});

// DELETE /events/:eventId/organizers/:userId
app.delete('/events/:eventId/organizers/:userId', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser || !hasRole(currentUser, 'manager')) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        const eventId = parseInt(req.params.eventId);
        const userId = parseInt(req.params.userId);

        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }

        const organizer = await prisma.eventOrganizer.findFirst({
            where: { eventId, userId }
        });

        if (!organizer) {
            return res.status(404).json({ error: 'Organizer not found' });
        }

        await prisma.eventOrganizer.delete({ where: { id: organizer.id } });
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST /events/:eventId/guests
app.post('/events/:eventId/guests', requireAuth, async (req, res) => {
    try {
        console.log('[POST /events/:eventId/guests] Request:', { eventId: req.params.eventId, body: req.body });
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser) {
            console.log('[POST /events/:eventId/guests] Unauthorized');
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const eventId = parseInt(req.params.eventId);

        const event = await prisma.event.findUnique({
            where: { id: eventId },
            include: { organizers: true, guests: true }
        });

        if (!event) {
            console.log('[POST /events/:eventId/guests] Event not found:', eventId);
            return res.status(404).json({ error: 'Event not found' });
        }

        const isOrganizer = event.organizers.some(o => o.userId === currentUser.id);
        const isManager = hasRole(currentUser, 'manager');
        const isSuperuser = currentUser.role === 'superuser';
        console.log('[POST /events/:eventId/guests] User:', { utorid: currentUser.utorid, role: currentUser.role, isOrganizer, isManager, isSuperuser });

        if (!isManager && !isSuperuser && !isOrganizer) {
            console.log('[POST /events/:eventId/guests] Forbidden');
            return res.status(403).json({ error: 'Forbidden' });
        }

        // Managers, superusers, and organizers can add guests to unpublished events
        // No need to check published status - all authorized users can add guests

        const { utorid } = req.body;
        if (!utorid) {
            console.log('[POST /events/:eventId/guests] Missing utorid');
            return res.status(400).json({ error: 'Missing utorid' });
        }

        const user = await prisma.user.findUnique({ where: { utorid } });
        if (!user) {
            console.log('[POST /events/:eventId/guests] User not found:', utorid);
            return res.status(404).json({ error: 'User not found' });
        }
        console.log('[POST /events/:eventId/guests] User found:', { id: user.id, utorid: user.utorid });

        // Check capacity first (before checking endTime) for manager adding guests
        const now = new Date();
        if (event.capacity !== null && event.guests.length >= event.capacity) {
            return res.status(410).json({ error: 'Event is full' });
        }

        if (event.endTime < now) {
            return res.status(410).json({ error: 'Event has ended' });
        }

        // Check if user is an organizer
        if (event.organizers.some(o => o.userId === user.id)) {
            return res.status(400).json({ error: 'User is an organizer' });
        }

        // Check if user is already a guest
        if (event.guests.some(g => g.userId === user.id)) {
            return res.status(400).json({ error: 'User is already a guest' });
        }

        await prisma.eventGuest.create({
            data: {
                eventId,
                userId: user.id
            }
        });

        const updatedEvent = await prisma.event.findUnique({
            where: { id: eventId },
            include: { guests: true }
        });

        res.status(201).json({
            id: updatedEvent.id,
            name: updatedEvent.name,
            location: updatedEvent.location,
            guestAdded: {
                id: user.id,
                utorid: user.utorid,
                name: user.name
            },
            numGuests: updatedEvent.guests.length
        });
    } catch (error) {
        if (error.code === 'P2002') {
            return res.status(400).json({ error: 'User already registered' });
        }
        res.status(500).json({ error: error.message });
    }
});

// POST /events/:eventId/guests/me
app.post('/events/:eventId/guests/me', requireAuth, async (req, res) => {
    try {
        console.log('[POST /events/:eventId/guests/me] Request:', req.params.eventId);
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser) {
            console.log('[POST /events/:eventId/guests/me] Unauthorized');
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const eventId = parseInt(req.params.eventId);
        console.log('[POST /events/:eventId/guests/me] User:', { utorid: currentUser.utorid });

        const event = await prisma.event.findUnique({
            where: { id: eventId },
            include: { guests: true, organizers: true }
        });

        if (!event) {
            console.log('[POST /events/:eventId/guests/me] Event not found:', eventId);
            return res.status(404).json({ error: 'Event not found' });
        }
        console.log('[POST /events/:eventId/guests/me] Event:', { id: event.id, published: event.published, startTime: event.startTime, endTime: event.endTime, type: typeof event.published });

        // Check published status first
        const isPublished = parseBoolean(event.published);
        console.log('[POST /events/:eventId/guests/me] Parsed published:', isPublished);
        if (isPublished !== true) {
            console.log('[POST /events/:eventId/guests/me] Event not published');
            return res.status(404).json({ error: 'Event not found' });
        }

        // Check if event has started or ended
        const now = new Date();
        if (event.startTime < now) {
            console.log('[POST /events/:eventId/guests/me] Event has started');
            return res.status(400).json({ error: 'Event has started' });
        }

        if (event.endTime < now) {
            console.log('[POST /events/:eventId/guests/me] Event has ended');
            return res.status(410).json({ error: 'Event has ended' });
        }

        if (event.capacity !== null && event.guests.length >= event.capacity) {
            console.log('[POST /events/:eventId/guests/me] Event is full');
            return res.status(410).json({ error: 'Event is full' });
        }

        // Check if user is an organizer
        if (event.organizers.some(o => o.userId === currentUser.id)) {
            console.log('[POST /events/:eventId/guests/me] Organizers cannot be guests');
            return res.status(400).json({ error: 'Organizers cannot be guests' });
        }

        // Check if already registered
        if (event.guests.some(g => g.userId === currentUser.id)) {
            console.log('[POST /events/:eventId/guests/me] Already registered');
            return res.status(400).json({ error: 'Already registered' });
        }

        console.log('[POST /events/:eventId/guests/me] Adding guest...');

        await prisma.eventGuest.create({
            data: {
                eventId,
                userId: currentUser.id
            }
        });

        const updatedEvent = await prisma.event.findUnique({
            where: { id: eventId },
            include: { guests: true }
        });

        res.status(201).json({
            id: updatedEvent.id,
            name: updatedEvent.name,
            location: updatedEvent.location,
            guestAdded: {
                id: currentUser.id,
                utorid: currentUser.utorid,
                name: currentUser.name
            },
            numGuests: updatedEvent.guests.length
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE /events/:eventId/guests/me
app.delete('/events/:eventId/guests/me', requireAuth, async (req, res) => {
    try {
        console.log('[DELETE /events/:eventId/guests/me] Request:', req.params.eventId);
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser) {
            console.log('[DELETE /events/:eventId/guests/me] Unauthorized');
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const eventId = parseInt(req.params.eventId);
        console.log('[DELETE /events/:eventId/guests/me] User:', { utorid: currentUser.utorid });

        const event = await prisma.event.findUnique({
            where: { id: eventId },
            include: { guests: true }
        });

        if (!event) {
            console.log('[DELETE /events/:eventId/guests/me] Event not found:', eventId);
            return res.status(404).json({ error: 'Event not found' });
        }
        console.log('[DELETE /events/:eventId/guests/me] Event:', { id: event.id, endTime: event.endTime, published: event.published, type: typeof event.published });

        // Check published status first
        const isPublished = parseBoolean(event.published);
        console.log('[DELETE /events/:eventId/guests/me] Parsed published:', isPublished);
        if (isPublished !== true) {
            console.log('[DELETE /events/:eventId/guests/me] Event not published');
            return res.status(404).json({ error: 'Event not found' });
        }

        // Check if guest exists
        const guest = await prisma.eventGuest.findFirst({
            where: { eventId, userId: currentUser.id }
        });

        if (!guest) {
            console.log('[DELETE /events/:eventId/guests/me] Not registered');
            return res.status(404).json({ error: 'Not registered for this event' });
        }

        // Check if event has ended (410 takes precedence over other errors)
        const now = new Date();
        if (event.endTime < now) {
            console.log('[DELETE /events/:eventId/guests/me] Event has ended');
            return res.status(410).json({ error: 'Event has ended' });
        }

        console.log('[DELETE /events/:eventId/guests/me] Deleting guest...');
        await prisma.eventGuest.delete({ where: { id: guest.id } });
        res.status(204).send();
    } catch (error) {
        console.log('[DELETE /events/:eventId/guests/me] Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// DELETE /events/:eventId/guests/:userId
app.delete('/events/:eventId/guests/:userId', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser || !hasRole(currentUser, 'manager')) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        const eventId = parseInt(req.params.eventId);
        const userId = parseInt(req.params.userId);

        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }

        const guest = await prisma.eventGuest.findFirst({
            where: { eventId, userId }
        });

        if (!guest) {
            return res.status(404).json({ error: 'Guest not found' });
        }

        await prisma.eventGuest.delete({ where: { id: guest.id } });
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST /events/:eventId/transactions
app.post('/events/:eventId/transactions', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        const eventId = parseInt(req.params.eventId);

        const event = await prisma.event.findUnique({
            where: { id: eventId },
            include: { organizers: true, guests: { include: { user: true } } }
        });

        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }

        const isOrganizer = event.organizers.some(o => o.userId === currentUser.id);
        const isManager = hasRole(currentUser, 'manager');

        if (!isManager && !isOrganizer) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        const { type, utorid, amount, remark } = req.body;

        if (type !== 'event') {
            return res.status(400).json({ error: 'Invalid type' });
        }

        const parsedAmount = parseInteger(amount);
        if (parsedAmount === null || parsedAmount <= 0) {
            return res.status(400).json({ error: 'Invalid amount' });
        }

        if (utorid) {
            // Award to single user
            const user = await prisma.user.findUnique({ where: { utorid } });
            if (!user) {
                return res.status(400).json({ error: 'User not found' });
            }

            // Check if user is a guest
            if (!event.guests.some(g => g.userId === user.id)) {
                return res.status(400).json({ error: 'User is not a guest' });
            }

            if (event.pointsRemain < parsedAmount) {
                return res.status(400).json({ error: 'Insufficient points' });
            }

            const transaction = await prisma.transaction.create({
                data: {
                    userId: user.id,
                    type: 'event',
                    amount: parsedAmount,
                    relatedId: eventId,
                    promotionIds: '[]',
                    remark: remark || '',
                    createdBy: currentUser.utorid
                }
            });

            await prisma.user.update({
                where: { id: user.id },
                data: { points: { increment: parsedAmount } }
            });

            await prisma.event.update({
                where: { id: eventId },
                data: {
                    pointsRemain: { decrement: parsedAmount },
                    pointsAwarded: { increment: parsedAmount }
                }
            });

            res.status(201).json({
                id: transaction.id,
                recipient: user.utorid,
                awarded: parsedAmount,
                type: 'event',
                relatedId: eventId,
                remark: transaction.remark,
                createdBy: currentUser.utorid
            });
        } else {
            // Award to all guests
            const totalAmount = parsedAmount * event.guests.length;
            if (event.pointsRemain < totalAmount) {
                return res.status(400).json({ error: 'Insufficient points' });
            }

            const transactions = [];
            for (const guest of event.guests) {
                const transaction = await prisma.transaction.create({
                    data: {
                        userId: guest.userId,
                        type: 'event',
                        amount: parsedAmount,
                        relatedId: eventId,
                        promotionIds: '[]',
                        remark: remark || '',
                        createdBy: currentUser.utorid
                    }
                });

                await prisma.user.update({
                    where: { id: guest.userId },
                    data: { points: { increment: parsedAmount } }
                });

                transactions.push({
                    id: transaction.id,
                    recipient: guest.user.utorid,
                    awarded: parsedAmount,
                    type: 'event',
                    relatedId: eventId,
                    remark: transaction.remark,
                    createdBy: currentUser.utorid
                });
            }

            await prisma.event.update({
                where: { id: eventId },
                data: {
                    pointsRemain: { decrement: totalAmount },
                    pointsAwarded: { increment: totalAmount }
                }
            });

            res.status(201).json(transactions);
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST /promotions
app.post('/promotions', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser || !hasRole(currentUser, 'manager')) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        // Check for empty payload
        if (!req.body || Object.keys(req.body).length === 0) {
            return res.status(400).json({ error: 'Empty payload' });
        }

        const { name, description, type, startTime, endTime, minSpending, rate, points } = req.body;

        if (!name || !description || !type || !startTime || !endTime) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const normalizedType = normalizePromotionType(type);
        if (!normalizedType) {
            return res.status(400).json({ error: 'Invalid type' });
        }

        const start = new Date(startTime);
        const end = new Date(endTime);
        const now = new Date();

        if (start < now) {
            return res.status(400).json({ error: 'Start time cannot be in the past' });
        }

        if (end <= start) {
            return res.status(400).json({ error: 'End time must be after start time' });
        }

        const parsedMinSpending = parseNumber(minSpending);
        if (minSpending !== undefined && minSpending !== null) {
            if (parsedMinSpending === null || parsedMinSpending <= 0) {
                return res.status(400).json({ error: 'Invalid minSpending' });
            }
        }

        const parsedRate = parseNumber(rate);
        if (rate !== undefined && rate !== null) {
            if (parsedRate === null || parsedRate <= 0) {
                return res.status(400).json({ error: 'Invalid rate' });
            }
        }

        const parsedPoints = parseInteger(points);
        // points can be null/undefined - it's optional
        if (points !== undefined && points !== null) {
            if (parsedPoints === null || parsedPoints < 0) {
                return res.status(400).json({ error: 'Invalid points' });
            }
        }

        const promotion = await prisma.promotion.create({
            data: {
                name,
                description,
                type: normalizedType,
                startTime: start,
                endTime: end,
                minSpending: parsedMinSpending,
                rate: parsedRate,
                points: parsedPoints
            }
        });

        res.status(201).json({
            id: promotion.id,
            name: promotion.name,
            description: promotion.description,
            type: promotion.type,
            startTime: promotion.startTime.toISOString(),
            endTime: promotion.endTime.toISOString(),
            minSpending: promotion.minSpending,
            rate: promotion.rate,
            points: promotion.points
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /promotions
app.get('/promotions', optionalAuth, async (req, res) => {
    try {
        let currentUser = null;
        if (req.auth) {
            currentUser = await getUserFromAuth(req.auth);
        }

        const { name, type, started, ended, page = 1, limit = 10 } = req.query;

        if (started !== undefined && ended !== undefined) {
            return res.status(400).json({ error: 'Cannot specify both started and ended' });
        }

        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);

        // Validate pagination parameters
        if (isNaN(pageNum) || pageNum < 1) {
            return res.status(400).json({ error: 'Invalid page parameter' });
        }
        if (isNaN(limitNum) || limitNum < 1) {
            return res.status(400).json({ error: 'Invalid limit parameter' });
        }

        const where = {};
        const now = new Date();

        if (name) where.name = { contains: name };

        if (type !== undefined) {
            const normalizedFilterType = normalizePromotionType(type);
            if (!normalizedFilterType) {
                return res.status(400).json({ error: 'Invalid type' });
            }
            where.type = normalizedFilterType;
        }

        const isManager = currentUser && hasRole(currentUser, 'manager');
        const isSuperuser = currentUser && currentUser.role === 'superuser';

        if (isManager || isSuperuser) {
            if (started === 'true') where.startTime = { lte: now };
            if (started === 'false') where.startTime = { gt: now };
            if (ended === 'true') where.endTime = { lte: now };
            if (ended === 'false') where.endTime = { gt: now };
            // If no filters specified, show all promotions
        } else {
            // Regular users only see active promotions
            where.startTime = { lte: now };
            where.endTime = { gte: now };
        }

        let allPromotions = await prisma.promotion.findMany({ where });

        // For regular users, filter out used one-time promotions
        if (!isManager && !isSuperuser && currentUser) {
            const used = await prisma.userPromotion.findMany({
                where: { userId: currentUser.id },
                select: { promotionId: true }
            });
            const usedIds = new Set(used.map(u => u.promotionId));
            allPromotions = allPromotions.filter(p => !usedIds.has(p.id));
        }

        const count = allPromotions.length;
        const promotions = allPromotions.slice((pageNum - 1) * limitNum, pageNum * limitNum);

        const results = promotions.map(p => {
            const result = {
                id: p.id,
                name: p.name,
                type: p.type,
                endTime: p.endTime.toISOString(),
                minSpending: p.minSpending,
                rate: p.rate,
                points: p.points
            };

            if (isManager || isSuperuser) {
                result.startTime = p.startTime.toISOString();
            }

            return result;
        });

        res.json({ count, results });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /promotions/:promotionId
app.get('/promotions/:promotionId', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const promotionId = parseInt(req.params.promotionId);

        const promotion = await prisma.promotion.findUnique({
            where: { id: promotionId }
        });

        if (!promotion) {
            return res.status(404).json({ error: 'Promotion not found' });
        }

        const now = new Date();
        const isManager = hasRole(currentUser, 'manager');
        const isSuperuser = currentUser.role === 'superuser';

        if (!isManager && !isSuperuser && (promotion.startTime > now || promotion.endTime < now)) {
            return res.status(404).json({ error: 'Promotion not found' });
        }

        const response = {
            id: promotion.id,
            name: promotion.name,
            description: promotion.description,
            type: promotion.type,
            endTime: promotion.endTime.toISOString(),
            minSpending: promotion.minSpending,
            rate: promotion.rate,
            points: promotion.points
        };

        // Only managers and superusers see startTime
        if (isManager || isSuperuser) {
            response.startTime = promotion.startTime.toISOString();
        }

        res.json(response);
    } catch (error) {
        console.error('Error in GET /promotions/:promotionId:', error);
        res.status(500).json({ error: error.message });
    }
});

// PATCH /promotions/:promotionId
app.patch('/promotions/:promotionId', requireAuth, async (req, res) => {
    try {
        console.log('[PATCH /promotions/:promotionId] Request:', { promotionId: req.params.promotionId, body: req.body });
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser || !hasRole(currentUser, 'manager')) {
            console.log('[PATCH /promotions/:promotionId] Forbidden');
            return res.status(403).json({ error: 'Forbidden' });
        }

        const promotionId = parseInt(req.params.promotionId);
        const promotion = await prisma.promotion.findUnique({ where: { id: promotionId } });

        if (!promotion) {
            console.log('[PATCH /promotions/:promotionId] Promotion not found:', promotionId);
            return res.status(404).json({ error: 'Promotion not found' });
        }
        console.log('[PATCH /promotions/:promotionId] Promotion:', { id: promotion.id, startTime: promotion.startTime });

        const { name, description, type, startTime, endTime, minSpending, rate, points } = req.body;
        const updateData = {};
        const now = new Date();
        const hasMinSpending = Object.prototype.hasOwnProperty.call(req.body, 'minSpending');
        const hasRate = Object.prototype.hasOwnProperty.call(req.body, 'rate');
        const hasPoints = Object.prototype.hasOwnProperty.call(req.body, 'points');
        let parsedMinSpending = null;
        if (hasMinSpending) {
            if (minSpending === null) {
                // Allow setting to null
                parsedMinSpending = null;
            } else {
                parsedMinSpending = parseNumber(minSpending);
                if (parsedMinSpending === null || parsedMinSpending <= 0) {
                    return res.status(400).json({ error: 'Invalid minSpending' });
                }
            }
        }
        let parsedRate = null;
        if (hasRate) {
            if (rate === null) {
                // Allow setting to null
                parsedRate = null;
            } else {
                parsedRate = parseNumber(rate);
                if (parsedRate === null || parsedRate <= 0) {
                    return res.status(400).json({ error: 'Invalid rate' });
                }
            }
        }
        let parsedPoints = null;
        if (hasPoints) {
            if (points === null) {
                // Allow setting to null
                parsedPoints = null;
            } else {
                parsedPoints = parseInteger(points);
                // Allow points to be 0 or positive integer
                if (parsedPoints === null || parsedPoints < 0) {
                    return res.status(400).json({ error: 'Invalid points' });
                }
            }
        }

        if (startTime !== undefined || endTime !== undefined) {
            const newStart = startTime ? new Date(startTime) : promotion.startTime;
            const newEnd = endTime ? new Date(endTime) : promotion.endTime;

            // Only check if start time is in past if actually updating it
            if (startTime && newStart < now) {
                return res.status(400).json({ error: 'Start time cannot be in the past' });
            }

            if (newEnd <= newStart) {
                return res.status(400).json({ error: 'End time must be after start time' });
            }

            if (startTime) updateData.startTime = newStart;
            if (endTime) {
                if (promotion.endTime < now) {
                    return res.status(400).json({ error: 'Cannot update end time after promotion has ended' });
                }
                updateData.endTime = newEnd;
            }
        }

        if ((name !== undefined || description !== undefined || type !== undefined || minSpending !== undefined || rate !== undefined || points !== undefined) && promotion.startTime < now) {
            return res.status(400).json({ error: 'Cannot update these fields after promotion has started' });
        }

        if (name !== undefined && name !== null) updateData.name = name;
        if (description !== undefined && description !== null) updateData.description = description;
        if (type !== undefined && type !== null) {
            console.log('[PATCH /promotions/:promotionId] Processing type:', type);
            const normalizedType = normalizePromotionType(type);
            if (!normalizedType) {
                console.log('[PATCH /promotions/:promotionId] Invalid type');
                return res.status(400).json({ error: 'Invalid type' });
            }
            updateData.type = normalizedType;
        }
        if (minSpending !== undefined) {
            console.log('[PATCH /promotions/:promotionId] Processing minSpending:', minSpending);
            updateData.minSpending = parsedMinSpending;
        }
        if (rate !== undefined) {
            console.log('[PATCH /promotions/:promotionId] Processing rate:', rate);
            updateData.rate = parsedRate;
        }
        if (points !== undefined) {
            console.log('[PATCH /promotions/:promotionId] Processing points:', points);
            updateData.points = parsedPoints;
        }

        console.log('[PATCH /promotions/:promotionId] updateData:', updateData);
        const updated = await prisma.promotion.update({
            where: { id: promotionId },
            data: updateData
        });

        const response = {
            id: updated.id,
            name: updated.name,
            type: updated.type
        };

        if (startTime !== undefined) response.startTime = updated.startTime.toISOString();
        if (endTime !== undefined) response.endTime = updated.endTime.toISOString();
        if (description !== undefined) response.description = updated.description;
        if (minSpending !== undefined) response.minSpending = updated.minSpending;
        if (rate !== undefined) response.rate = updated.rate;
        if (points !== undefined) response.points = updated.points;

        console.log('[PATCH /promotions/:promotionId] Response:', response);
        res.json(response);
    } catch (error) {
        console.log('[PATCH /promotions/:promotionId] Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// DELETE /promotions/:promotionId
app.delete('/promotions/:promotionId', requireAuth, async (req, res) => {
    try {
        const currentUser = await getUserFromAuth(req.auth);
        if (!currentUser || !hasRole(currentUser, 'manager')) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        const promotionId = parseInt(req.params.promotionId);
        const promotion = await prisma.promotion.findUnique({ where: { id: promotionId } });

        if (!promotion) {
            return res.status(404).json({ error: 'Promotion not found' });
        }

        const now = new Date();
        // Cannot delete ongoing promotions (started but not ended)
        // But can delete unstarted promotions and ended promotions
        if (promotion.startTime <= now && promotion.endTime > now) {
            return res.status(403).json({ error: 'Cannot delete ongoing promotion' });
        }

        await prisma.promotion.delete({ where: { id: promotionId } });
        res.status(204).send();
    } catch (error) {
        console.error('Error in DELETE /promotions/:promotionId:', error);
        res.status(500).json({ error: error.message });
    }
});

// Request logging middleware - must be before routes
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

// Error handling middleware - must be before 405 handler
app.use((err, req, res, next) => {
    if (err.name === 'UnauthorizedError' || err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    // Log error for debugging
    console.error('Error:', err.name, err.message, err.stack);
    next(err);
});

// 405 Method Not Allowed handler
app.use((req, res) => {
    res.status(405).json({ error: 'Method Not Allowed' });
});

const server = app.listen(port, '0.0.0.0', () => {
    console.log(`[SERVER] Starting server on port ${port}`);
    console.log(`[SERVER] Listening on 0.0.0.0:${port} (Railway accessible)`);
    console.log(`[SERVER] JWT_SECRET loaded: ${JWT_SECRET ? 'YES' : 'NO'}`);
    console.log(`[SERVER] Ready to accept connections`);
});

server.on('error', (err) => {
    console.error(`cannot start server: ${err.message}`);
    process.exit(1);
});
