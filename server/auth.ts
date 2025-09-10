import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db';
import { lawyers, verificationRequests } from '@shared/schema';
import { eq } from 'drizzle-orm';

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
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '30d' });
}

export function verifyToken(token: string): any {
  return jwt.verify(token, JWT_SECRET);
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
  try {
    const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.auth_token;
    
    if (!token) {
      return res.status(401).json({ message: 'Token d\'authentification requis' });
    }

    const decoded = verifyToken(token);
    
    // Use database instead of MemStorage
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

    // Only allow admin access for the main admin account
    const adminEmails = ["admin@agents.ca"];
    if (adminEmails.includes(user.email)) {
      return next();
    }

    return res.status(403).json({ message: "Accès administrateur requis" });
  } catch (error) {
    console.error('Admin auth error:', error);
    return res.status(401).json({ message: 'Token invalide' });
  }
};

export const createAuthMiddleware = (storage: any) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.auth_token;
      
      console.log(`[AUTH DEBUG] Path: ${req.path}, Token present: ${!!token}, Cookies:`, req.cookies);
      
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
      console.error('Auth error:', error);
      return res.status(401).json({ message: 'Token invalide' });
    }
  };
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