
import { createContext } from 'react';

export interface AuthUser {
    id: number;
    correo_electronico: string;
    perfil_id: number;
    rol: string;
}

export interface AuthContextProps {
    user: AuthUser | null;
    isAuthenticated: boolean;
    loading: boolean;
    login: (user: AuthUser) => Promise<void>;
    logout: () => Promise<void>;
    hasRole: (roles: string | string[]) => boolean;
    hasPermission: (permission: string) => boolean;
}

export const AuthContext = createContext<AuthContextProps>({
    user: null,
    isAuthenticated: false,
    loading: true,
    login: async () => {},
    logout: async () => {},
    hasRole: () => false,
    hasPermission: () => false
});