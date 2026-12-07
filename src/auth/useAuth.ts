import { useContext } from 'react';

import { AuthContext } from './AuthContext';
import type { AuthContextProps } from './AuthContext';

export const useAuth = (): AuthContextProps  => {
    return useContext(AuthContext);
};
