import jwt from 'jsonwebtoken';

// Generates the short-lived access token containing user ID and Role
export const generateAccessToken = (userId: string, role: string) => {
    return jwt.sign(
        { id: userId, role }, 
        process.env.JWT_SECRET as string, 
        { expiresIn: '1h' } // Matches process.env.JWT_EXPIRES_IN ideally
    );
};

// Generates the long-lived refresh token
export const generateRefreshToken = (userId: string) => {
    return jwt.sign(
        { id: userId }, 
        process.env.JWT_SECRET as string, 
        { expiresIn: '7d' }
    );
};