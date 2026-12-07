
import type { ReactNode } from 'react';
import { Redirect } from 'react-router-dom';

import { useAuth } from './useAuth';

interface Props {
    children: ReactNode;
    roles?: string[];
}

const ProtectedRoute: React.FC<Props> = ({
    children,
    roles
}) => {

    const { user, loading, isAuthenticated, hasRole } = useAuth();

    // console.log("protected.route.user", user);

    // Esperar a recuperar la sesión
    if (loading) {
        return null;
    }

    // Usuario sin sesión
    if (!isAuthenticated) {
        return <Redirect to="/login" />;
    }

    // Usuario sin permisos para esta ruta
    if (roles && !hasRole(roles)) {
        return <Redirect to="/login" />;
    }

    if (user?.rol === 'Administrador') {
        return <Redirect to="/manage" />;
    }

    if (user?.rol === 'Operador') {
        return <Redirect to="/operador" />;
    }

    if (user?.rol === 'Cliente') {
        return <Redirect to="/turn" />;
    }

    return <>{children}</>;
};

export default ProtectedRoute;
