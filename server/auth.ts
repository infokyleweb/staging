import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db';
import { lawyers, verificationRequests, activeSessions, loginAttempts, twoFactorCodes, adminUsers } from '@shared/schema';
import { eq, and, gt, lt } from 'drizzle-orm';
import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const SALT_ROUNDS = 12;

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    email: string;
    firstName: string;
    lastName: string;
    barreauNumber: string;
    isVerified: boolean;
    isActive: boolean;
  };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function comparePassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

export function generateToken(payload: any): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' }); // Reduced from 30d to 8h for security
}

export function verifyToken(token: string): any {
  return jwt.verify(token, JWT_SECRET);
}

// Generate secure session token
export function generateSecureSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// Log login attempt for security monitoring
export async function logLoginAttempt(
  email: string, 
  ipAddress: string, 
  success: boolean, 
  userAgent?: string, 
  failureReason?: string
): Promise<void> {
  try {
    await db.insert(loginAttempts).values({
      email,
      ipAddress,
      success,
      userAgent: userAgent || null,
      failureReason: failureReason || null,
      location: await getLocationFromIP(ipAddress)
    });
  } catch (error) {
    console.error('Failed to log login attempt:', error);
  }
}

// Check for too many failed login attempts
export async function checkFailedLoginAttempts(email: string, ipAddress: string): Promise<boolean> {
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
  
  try {
    const recentFailures = await db
      .select()
      .from(loginAttempts)
      .where(
        and(
          eq(loginAttempts.email, email),
          eq(loginAttempts.success, false),
          gt(loginAttempts.attemptedAt, fifteenMinutesAgo)
        )
      );
    
    return recentFailures.length >= 5; // Block after 5 failed attempts in 15 minutes
  } catch (error) {
    console.error('Failed to check login attempts:', error);
    return false;
  }
}

// Create new session (invalidates previous sessions for the same user)
export async function createSecureSession(
  lawyerId: number, 
  ipAddress: string, 
  userAgent?: string
): Promise<string> {
  const sessionToken = generateSecureSessionToken();
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000); // 8 hours
  
  try {
    // First, invalidate all existing sessions for this lawyer
    await db
      .update(activeSessions)
      .set({ isActive: false })
      .where(eq(activeSessions.lawyerId, lawyerId));
    
    // Create new session
    await db.insert(activeSessions).values({
      lawyerId,
      sessionToken,
      ipAddress,
      userAgent: userAgent || null,
      expiresAt,
      location: await getLocationFromIP(ipAddress)
    });
    
    return sessionToken;
  } catch (error) {
    console.error('Failed to create session:', error);
    throw new Error('Failed to create secure session');
  }
}

// Validate session and check for suspicious activity
export async function validateSession(sessionToken: string, currentIP: string): Promise<any> {
  try {
    const session = await db
      .select()
      .from(activeSessions)
      .where(
        and(
          eq(activeSessions.sessionToken, sessionToken),
          eq(activeSessions.isActive, true),
          gt(activeSessions.expiresAt, new Date())
        )
      )
      .limit(1);
    
    if (session.length === 0) {
      return null; // Invalid or expired session
    }
    
    const activeSession = session[0];
    
    // Check for IP address changes (potential account sharing)
    if (activeSession.ipAddress !== currentIP) {
      console.warn(`IP address change detected for lawyer ${activeSession.lawyerId}: ${activeSession.ipAddress} -> ${currentIP}`);
      
      // Log suspicious activity
      await db.insert(loginAttempts).values({
        email: `lawyer_${activeSession.lawyerId}`,
        ipAddress: currentIP,
        success: false,
        failureReason: 'ip_address_change',
        userAgent: null,
        location: await getLocationFromIP(currentIP)
      });
      
      // Invalidate session for security
      await db
        .update(activeSessions)
        .set({ isActive: false })
        .where(eq(activeSessions.id, activeSession.id));
      
      return null;
    }
    
    // Update last activity
    await db
      .update(activeSessions)
      .set({ lastActivity: new Date() })
      .where(eq(activeSessions.id, activeSession.id));
    
    return activeSession;
  } catch (error) {
    console.error('Failed to validate session:', error);
    return null;
  }
}

// Invalidate session (logout)
export async function invalidateSession(sessionToken: string): Promise<void> {
  try {
    await db
      .update(activeSessions)
      .set({ isActive: false })
      .where(eq(activeSessions.sessionToken, sessionToken));
  } catch (error) {
    console.error('Failed to invalidate session:', error);
  }
}

// Get approximate location from IP (mock implementation)
async function getLocationFromIP(ipAddress: string): Promise<string | null> {
  // In production, you would use a service like GeoIP or similar
  // For now, return mock data
  if (ipAddress.startsWith('192.168') || ipAddress.startsWith('127.0')) {
    return 'Local Network';
  }
  return 'Montreal, QC, Canada'; // Mock location
}

// Two-Factor Authentication Functions

// Generate a secure 6-digit code
export function generate2FACode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Create and store 2FA code
export async function create2FACode(
  lawyerId: number, 
  email: string,
  method: 'sms' | 'email', 
  destination: string
): Promise<string> {
  const code = generate2FACode();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  try {
    // Invalidate any existing codes for this lawyer
    await db
      .update(twoFactorCodes)
      .set({ isUsed: true })
      .where(eq(twoFactorCodes.lawyerId, lawyerId));

    // Create new code
    await db.insert(twoFactorCodes).values({
      email,
      lawyerId,
      code,
      method,
      destination,
      expiresAt
    });

    return code;
  } catch (error) {
    console.error('Failed to create 2FA code:', error);
    throw new Error('Failed to generate verification code');
  }
}

// Verify 2FA code
export async function verify2FACode(
  lawyerId: number, 
  inputCode: string
): Promise<boolean> {
  try {
    const validCodes = await db
      .select()
      .from(twoFactorCodes)
      .where(
        and(
          eq(twoFactorCodes.lawyerId, lawyerId),
          eq(twoFactorCodes.isUsed, false),
          gt(twoFactorCodes.expiresAt, new Date())
        )
      )
      .limit(1);

    if (validCodes.length === 0) {
      return false; // No valid code found
    }

    const codeRecord = validCodes[0];

    // Increment attempt counter
    await db
      .update(twoFactorCodes)
      .set({ attempts: codeRecord.attempts + 1 })
      .where(eq(twoFactorCodes.id, codeRecord.id));

    // Block after 3 failed attempts
    if (codeRecord.attempts >= 3) {
      await db
        .update(twoFactorCodes)
        .set({ isUsed: true })
        .where(eq(twoFactorCodes.id, codeRecord.id));
      return false;
    }

    // Check if code matches
    if (codeRecord.code === inputCode) {
      // Mark code as used
      await db
        .update(twoFactorCodes)
        .set({ isUsed: true })
        .where(eq(twoFactorCodes.id, codeRecord.id));
      return true;
    }

    return false;
  } catch (error) {
    console.error('Failed to verify 2FA code:', error);
    return false;
  }
}

// Send 2FA code via email
export async function sendEmailCode(email: string, code: string, lawyerName: string): Promise<boolean> {
  try {
    // In production, use SendGrid or similar email service
    console.log(`📧 2FA Email sent to ${email}`);
    console.log(`📧 Lawyer: ${lawyerName}`);
    console.log(`📧 Code: ${code}`);
    console.log(`📧 Subject: Code de vérification Agents - ${code}`);
    console.log(`📧 Message: Votre code de vérification à deux facteurs est: ${code}. Ce code expire dans 10 minutes.`);
    
    // Simulate email sending delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    return true; // In production, return actual email send result
  } catch (error) {
    console.error('Failed to send email 2FA code:', error);
    return false;
  }
}

// Send 2FA code via SMS  
export async function sendSMSCode(phone: string, code: string, lawyerName: string): Promise<boolean> {
  try {
    // In production, use Twilio or similar SMS service
    console.log(`📱 2FA SMS sent to ${phone}`);
    console.log(`📱 Lawyer: ${lawyerName}`);
    console.log(`📱 Code: ${code}`);
    console.log(`📱 Message: Agents - Votre code de vérification: ${code}. Expire dans 10 min.`);
    
    // Simulate SMS sending delay
    await new Promise(resolve => setTimeout(resolve, 800));
    
    return true; // In production, return actual SMS send result
  } catch (error) {
    console.error('Failed to send SMS 2FA code:', error);
    return false;
  }
}

// Clean up expired 2FA codes (should be run periodically)
export async function cleanupExpired2FACodes(): Promise<void> {
  try {
    await db
      .update(twoFactorCodes)
      .set({ isUsed: true })
      .where(lt(twoFactorCodes.expiresAt, new Date()));
  } catch (error) {
    console.error('Failed to cleanup expired 2FA codes:', error);
  }
}

export async function verifyBarreauNumber(barreauNumber: string, firstName: string, lastName: string): Promise<boolean> {
  // This would integrate with the Barreau du Québec API or database
  // For demo purposes, we'll simulate verification
  
  // Mock verification logic - in production, this would call the actual Barreau API
  const validNumbers = ['123456', '234567', '345678', '456789', '567890'];
  
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  return validNumbers.includes(barreauNumber) && firstName.length > 1 && lastName.length > 1;
}

export const requireAdminAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  console.log('RequireAdminAuth called for:', req.url);
  try {
    // Check for session token first (new secure method)
    const sessionToken = req.headers['x-session-token'] as string || req.cookies?.session_token;
    const clientIP = req.ip || req.connection.remoteAddress || '127.0.0.1';
    console.log('Session token exists:', !!sessionToken);
    
    if (sessionToken) {
      // Validate secure session
      const session = await validateSession(sessionToken, clientIP);
      if (session) {
        // Get lawyer data
        const [user] = await db.select().from(lawyers).where(eq(lawyers.id, session.lawyerId));
        if (user && user.isActive) {
          req.user = {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            barreauNumber: user.barreauNumber,
            isVerified: user.isVerified || false,
            isActive: user.isActive || false
          };
          
          // Check if user is admin (simplified check)
          const adminEmails = ["admin@agents.ca", "test@avocat.ca", "marie@avocat.ca", "info.kyleweb@gmail.com"];
          if (adminEmails.includes(user.email)) {
            return next();
          }
          
          // Also check admin_users table for future expansion
          try {
            const adminCheck = await db.execute(
              `SELECT id, is_active FROM admin_users WHERE email = '${user.email}' AND is_active = true`
            );
            if (adminCheck.rows.length > 0) {
              return next();
            }
          } catch (adminError) {
            console.error('Admin check error:', adminError);
          }
        }
      }
      // Session invalid or not admin
      return res.status(403).json({ 
        message: 'Accès administrateur requis',
        requiresReauth: true 
      });
    }
    
    // No session token
    return res.status(401).json({ message: 'Authentification administrateur requise' });
  } catch (error) {
    return res.status(401).json({ message: 'Token invalide' });
  }
};

export const requireAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    // Check for session token first (new secure method)
    const sessionToken = req.headers['x-session-token'] as string || req.cookies?.session_token;
    const clientIP = req.ip || req.connection.remoteAddress || '127.0.0.1';
    
    if (sessionToken) {
      // Validate secure session
      const session = await validateSession(sessionToken, clientIP);
      if (session) {
        // Get lawyer data
        const [user] = await db.select().from(lawyers).where(eq(lawyers.id, session.lawyerId));
        if (user && user.isActive) {
          req.user = {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            barreauNumber: user.barreauNumber,
            isVerified: user.isVerified || false,
            isActive: user.isActive || false
          };
          return next();
        }
      }
      // Session invalid, require new login
      return res.status(401).json({ 
        message: 'Session expirée ou invalide. Veuillez vous reconnecter.',
        requiresReauth: true 
      });
    }
    
    // Fallback to JWT token (legacy method) - will be phased out
    const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.auth_token;
    
    if (!token) {
      return res.status(401).json({ message: 'Token d\'authentification requis' });
    }

    const decoded = verifyToken(token);
    const [user] = await db.select().from(lawyers).where(eq(lawyers.id, decoded.id));
    
    if (!user) {
      return res.status(401).json({ message: 'Utilisateur non trouvé' });
    }

    if (!user.isActive) {
      return res.status(403).json({ 
        message: 'Compte non activé',
        status: user.isVerified === false ? 'pending_verification' : 'inactive'
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      barreauNumber: user.barreauNumber,
      isVerified: user.isVerified || false,
      isActive: user.isActive || false
    };
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Token invalide' });
  }
};

export const requireVerified = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user?.isVerified) {
    return res.status(403).json({ 
      message: 'Compte non vérifié',
      status: 'pending_verification'
    });
  }
  next();
};