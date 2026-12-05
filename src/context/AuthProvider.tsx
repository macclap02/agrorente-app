import React, { useEffect, useMemo, useState } from 'react';
import { pb, isPocketBaseConfigured, pocStorage } from '../lib/pocketbase';
import { AuthContext, AuthContextType, Provider } from './AuthContext';
import type { AuthModel } from 'pocketbase';

interface PocStoredUser {
  id: string;
  email: string;
  name: string;
  password?: string;
  subscription_tier: string;
  subscription_expires?: string;
  verified: boolean;
  collectionId: string;
  collectionName: string;
}

const POC_USERS_KEY = 'users';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthModel | null>(pb.authStore.model);
  const [isValid, setIsValid] = useState(pb.authStore.isValid);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(pb.authStore.model);
    setIsValid(pb.authStore.isValid);
    setLoading(false);

    const removeListener = pb.authStore.onChange((_token, model) => {
      setUser(model);
      setIsValid(pb.authStore.isValid);
    }, true);

    return () => {
      removeListener();
    };
  }, []);

  const authValue: AuthContextType = useMemo(() => ({
    user,
    isValid,
    loading,
    signInWithPassword: async (email, password) => {
      const normalizedEmail = email.trim().toLowerCase();
      if (isPocketBaseConfigured) {
        try {
          await pb.collection('users').authWithPassword(normalizedEmail, password);
          return {};
        } catch (err: any) {
          // Si erreur réseau (PocketBase éteint), fallback POC local si compte existant localement
          if (err?.status && err.status !== 0) {
            return { error: err.message || 'Identifiants invalides.' };
          }
        }
      }

      // Mode POC autonome (localStorage)
      const localUsers = pocStorage.get<PocStoredUser[]>(POC_USERS_KEY, []);
      const found = localUsers.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (!found || (found.password && found.password !== password)) {
        return { error: 'Email ou mot de passe incorrect (créez un compte si vous débutez en mode POC).' };
      }
      const { password: _pwd, ...safeModel } = found;
      pb.authStore.save(`poc-token-${Date.now()}`, safeModel as unknown as AuthModel);
      return {};
    },

    signUpWithPassword: async (email, password) => {
      const normalizedEmail = email.trim().toLowerCase();
      if (isPocketBaseConfigured) {
        try {
          await pb.collection('users').create({
            email: normalizedEmail,
            password,
            passwordConfirm: password,
            emailVisibility: true,
            subscription_tier: 'free',
          });
          await pb.collection('users').authWithPassword(normalizedEmail, password);
          return {};
        } catch (err: any) {
          if (err?.status && err.status !== 0) {
            return { error: err.message || "Impossible de créer le compte." };
          }
        }
      }

      // Mode POC autonome
      const localUsers = pocStorage.get<PocStoredUser[]>(POC_USERS_KEY, []);
      if (localUsers.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        return { error: 'Un compte existe déjà avec cette adresse email.' };
      }
      const newUser: PocStoredUser = {
        id: `POC-${Date.now().toString(36)}`,
        email: normalizedEmail,
        name: normalizedEmail.split('@')[0],
        password,
        subscription_tier: 'free',
        verified: true,
        collectionId: '_pb_users_auth_',
        collectionName: 'users',
      };
      pocStorage.set(POC_USERS_KEY, [...localUsers, newUser]);
      const { password: _pwd, ...safeModel } = newUser;
      pb.authStore.save(`poc-token-${Date.now()}`, safeModel as unknown as AuthModel);
      return {};
    },

    signInWithProvider: async (provider: Provider) => {
      if (!isPocketBaseConfigured) {
        return { error: 'La connexion OAuth nécessite un serveur PocketBase actif. Utilisez Email/Mot de passe en mode POC.' };
      }
      try {
        await pb.collection('users').authWithOAuth2({ provider });
        return {};
      } catch (err: any) {
        return { error: err.message };
      }
    },

    signOut: async () => {
      pb.authStore.clear();
      setUser(null);
      setIsValid(false);
    },

    loginAsGuest: async () => {
      // Uniquement disponible en développement local ou en mode POC autonome sans PocketBase
      if (isPocketBaseConfigured && !import.meta.env.DEV) {
        return { error: 'Le mode invité est désactivé en production.' };
      }
      const mockUser = {
        id: 'POC-DEMO-USER',
        email: 'demo@agrorente.africa',
        name: 'Compte Démo POC',
        // En mode POC autonome : plan 'free' par défaut (l'utilisateur peut tester l'upgrade sur /premium)
        subscription_tier: import.meta.env.DEV ? 'farmer' : 'free',
        verified: true,
        collectionId: '_pb_users_auth_',
        collectionName: 'users',
      };
      pb.authStore.save(`poc-demo-token-${Date.now()}`, mockUser as unknown as AuthModel);
      return {};
    },

    resetPasswordForEmail: async (email) => {
      if (!isPocketBaseConfigured) {
        return { error: 'Réinitialisation par email indisponible en mode POC hors-ligne.' };
      }
      try {
        await pb.collection('users').requestPasswordReset(email);
        return {};
      } catch (err: any) {
        return { error: err.message };
      }
    },

    updateProfile: async (attrs) => {
      try {
        if (!user?.id) throw new Error('Non connecté');
        if (isPocketBaseConfigured && !String(user.id).startsWith('POC-')) {
          const updated = await pb.collection('users').update(user.id, attrs);
          setUser(updated);
          return {};
        }
        const merged = { ...user, ...attrs };
        pb.authStore.save(pb.authStore.token || `poc-token-${Date.now()}`, merged as AuthModel);
        const localUsers = pocStorage.get<PocStoredUser[]>(POC_USERS_KEY, []);
        pocStorage.set(
          POC_USERS_KEY,
          localUsers.map((u) => (u.id === user.id ? { ...u, ...attrs } : u))
        );
        return {};
      } catch (err: any) {
        return { error: err.message };
      }
    },

    createQuickAccount: async () => {
      try {
        const timestamp = Date.now();
        const randomStr = Math.random().toString(36).substring(2, 8);
        const id = `POC-${randomStr}-${timestamp}`;
        const email = `user_${timestamp}@agrorente.temp`;

        const mockUser: PocStoredUser = {
          id,
          email,
          name: 'Utilisateur',
          subscription_tier: 'free',
          verified: true,
          collectionId: '_pb_users_auth_',
          collectionName: 'users',
        };

        pb.authStore.save(`poc-token-${timestamp}`, mockUser as unknown as AuthModel);
        return {
          success: true,
          user: mockUser as unknown as AuthModel,
          email,
          password: '',
        };
      } catch (err: unknown) {
        return {
          success: false,
          error: err instanceof Error ? err.message : 'Échec de la création du compte rapide',
        };
      }
    },
  }), [user, isValid, loading]);

  return (
    <AuthContext.Provider value={authValue}>
      {children}
    </AuthContext.Provider>
  );
}
