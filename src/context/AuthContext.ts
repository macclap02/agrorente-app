import { createContext, useContext } from 'react';
import type { AuthModel } from 'pocketbase';

export type Provider = 'google' | 'github' | 'azure' | 'facebook' | 'apple';

export interface AuthContextType {
  user: AuthModel | null;
  isValid: boolean;
  loading: boolean;
  signInWithPassword: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithPassword: (email: string, password: string) => Promise<{ error?: string }>;
  signInWithProvider: (provider: Provider) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  resetPasswordForEmail: (email: string) => Promise<{ error?: string }>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  updateProfile: (attrs: Record<string, any>) => Promise<{ error?: string }>;
  loginAsGuest: () => Promise<{ error?: string }>;
  createQuickAccount: () => Promise<{ 
    success: boolean; 
    user?: AuthModel;
    email?: string;
    password?: string;
    error?: string;
  }>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};