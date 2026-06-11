import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { generateAccessToken, generateRefreshToken } from '../utils/tokens';
import { insertUser, getUserByEmail,updateLastLogin, insertRefreshToken, getRefreshToken, revokeRefreshToken, insertBlacklistToken  } from '../models/authModel';
import { successRes, errorRes } from '../utils/response';
import { LoginDTO } from '../types';

export const registerUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            errorRes(res, 400, 'Name, email, and password are required');
            return;
        }

        const existingUser = await getUserByEmail(email);
        if (existingUser) {
            errorRes(res, 409, 'Email is already registered');
            return;
        }

        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        const newUser = await insertUser(name, email, passwordHash);

        successRes(res, 201, { user: newUser }, 'User registered successfully');
    } catch (error) {
        console.error('Registration Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};

export const loginUser = async (req: Request<{}, {}, LoginDTO>, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            errorRes(res, 400, 'Email and password are required');
            return;
        }

        const user = await getUserByEmail(email);
        
        // Check if user exists and hasn't been deactivated
        if (!user || !user.is_active) {
            errorRes(res, 401, 'Invalid credentials or inactive account');
            return;
        }

        // Verify the password hash
        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordValid) {
            errorRes(res, 401, 'Invalid credentials');
            return;
        }

        // Generate JWTs
        const accessToken = generateAccessToken(user.id, user.role);
        const refreshToken = generateRefreshToken(user.id);

        // Save refresh token to DB and update login timestamp
        await insertRefreshToken(user.id, refreshToken);
        await updateLastLogin(user.id);

        successRes(res, 200, { 
            accessToken, 
            refreshToken, 
            user: { id: user.id, role: user.role, name: user.name } 
        }, 'Login successful');
    } catch (error) {
        console.error('Login Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};

export const refreshToken = async (req: Request, res: Response): Promise<void> => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            errorRes(res, 400, 'Refresh token is required');
            return;
        }

        // 1. Verify token exists in the database and hasn't been revoked
        const dbToken = await getRefreshToken(refreshToken);
        if (!dbToken || dbToken.revoked_at) {
            errorRes(res, 403, 'Invalid or revoked refresh token');
            return;
        }

        // 2. Verify the token signature with jsonwebtoken
        let payload: any;
        try {
            payload = jwt.verify(refreshToken, process.env.JWT_SECRET as string);
        } catch (err) {
            errorRes(res, 403, 'Expired or malformed refresh token');
            return;
        }

        // 3. Generate fresh tokens
        // Note: For absolute security, you might want to query the DB here to ensure 
        // the user's role hasn't changed since the refresh token was issued.
        const newAccessToken = generateAccessToken(payload.id, payload.role || 'USER');
        const newRefreshToken = generateRefreshToken(payload.id);

        // 4. Token Rotation: Revoke the old one, save the new one
        await revokeRefreshToken(refreshToken);
        await insertRefreshToken(payload.id, newRefreshToken);

        successRes(res, 200, { 
            accessToken: newAccessToken, 
            refreshToken: newRefreshToken 
        }, 'Token refreshed successfully');
    } catch (error) {
        console.error('Refresh Token Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};

export const logoutUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const { refreshToken } = req.body;
        const authHeader = req.headers.authorization;
        const accessToken = authHeader?.split(' ')[1];

        // 1. Revoke the long-lived refresh token in the database
        if (refreshToken) {
            await revokeRefreshToken(refreshToken);
        }

        // 2. Blacklist the short-lived access token
        if (accessToken) {
            try {
                const decoded = jwt.decode(accessToken) as jwt.JwtPayload;
                if (decoded && decoded.exp) {
                    // Convert UNIX timestamp to a standard JS Date object
                    const expiresAt = new Date(decoded.exp * 1000);
                    await insertBlacklistToken(accessToken, expiresAt);
                }
            } catch (err) {
                console.warn('Failed to decode access token during logout');
            }
        }

        successRes(res, 200, null, 'Logged out successfully');
    } catch (error) {
        console.error('Logout Error:', error);
        errorRes(res, 500, 'Internal server error');
    }
};