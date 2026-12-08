
import { useIonRouter } from '@ionic/react';
import type { ReactNode } from 'react';
import { useEffect } from 'react';

import { useAuth } from './useAuth';

interface ProtectedRouteProps {
  children: ReactNode;
  roles?: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  roles
}) => {
  const router = useIonRouter();
  const { user, loading, isAuthenticated } = useAuth();

  const hasAccess =
    isAuthenticated &&
    !!user &&
    (!roles || roles.includes(user.rol));

  useEffect(() => {
    if (loading) return;

    if (!isAuthenticated || !user || !hasAccess) {
      router.push('/login', 'root', 'replace');
    }
  }, [loading, isAuthenticated, user, hasAccess, router]);

  // Esperar a que se complete la validación
  if (loading || !hasAccess) {
    return null;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
