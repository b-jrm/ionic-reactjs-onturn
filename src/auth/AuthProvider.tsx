
import type { ReactNode } from 'react';
import React, { useState, useEffect } from 'react';

import { Model as ModelUsuario } from '../app/db/models/usuarios';
import { Storage } from '../utils/Storage';

import type { AuthUser } from './AuthContext';
import { AuthContext } from './AuthContext';
import { ROLE_PERMISSIONS } from './permissions';

interface Props {
    children: ReactNode;
}

export const AuthProvider: React.FC<Props> = ({ children }) => {

    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);

    // Recuperar sesión al iniciar la aplicación
    useEffect(() => {

        const restoreSession = async (): Promise<void> => {
            try {

                const userID = Number(
                    Storage.get('auth.id')
                );

                if (userID > 0) {

                    // Consultar nuevamente el usuario en SQLite
                    const data = await ModelUsuario.getById(userID);

                    if (data && data.activo === 1) {
                        setUser(data);
                    } else {
                        Storage.remove('auth.id');
                    }
                }

            } catch (error) {
                console.error('Error recuperando sesión:', error);
                Storage.remove('auth.id');
            } finally {
                setLoading(false);
            }
        };

        void restoreSession();

    }, []);

    // Iniciar sesión
    const login = async (data: AuthUser): Promise<void> => {
        Storage.set('auth.id', Number(data.id));
        setUser(data);
    };

    // Cerrar sesión
    const logout = async (): Promise<void> => {

        Storage.remove('auth.id');

        setUser(null);
    };

    // Validar roles
    const hasRole = (roles: string | string[]): boolean => {

        if (!user) return false;

        const allowed = Array.isArray(roles) ? roles : [roles];

        return allowed.includes(user.rol);
    };

    const hasPermission = (permission: string): boolean => {
        if (!user) return false;
        return ROLE_PERMISSIONS[user.rol]?.includes(permission) ?? false;
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: !!user,
                loading,
                login,
                logout,
                hasRole,
                hasPermission
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};
