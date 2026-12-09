// src/App.tsx
import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
// import { useEffect } from 'react';
import { Redirect, Route } from 'react-router-dom';

/* CSS core de Ionic */
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

/* Tema Onturn (siempre después de los CSS de Ionic) */
import './theme/onturn.css';

// import { sqliteService } from './app/db/sqlite.service';
import { AuthProvider } from './auth/AuthProvider';
import ProtectedRoute from './auth/ProtectedRoute';
import Debug from './components/Debug';
import { ToastProvider } from './context/ToastProvider';
import Branches from './pages/Admin/Branches';
// import Dashboard from './pages/Admin/Dashboard';
import Monitoring from './pages/Admin/Monitoring';
import Positions from './pages/Admin/Positions';
import Reports from './pages/Admin/Reports';
import Services from './pages/Admin/Services';
import Users from './pages/Admin/Users';
import Workdays from './pages/Admin/Workdays';
import MyTurn from './pages/Client/MyTurn';
import RequestTurn from './pages/Client/RequestTurn';
import Login from './pages/Login';
import ServicePanel from './pages/Operator/ServicePanel';
import RoomScreen from './pages/RoomScreen';


setupIonicReact({ mode: 'md' });

const App: React.FC = () => {

  // useEffect(() => {
  //   const initializeSQLite = async () => {
  //     try {
  //       const sqlite = sqliteService;
  //       await sqlite.init();
  //       console.log('SQLite inicializado correctamente');
  //     } catch (e) {
  //       console.error('Error iniciando SQLite', e);
  //     }
  //   };

  //   initializeSQLite();
  // }, []);

  return (
    <IonApp>

      <AuthProvider>
        <ToastProvider>
            <IonReactRouter>
              <IonRouterOutlet>

                  <Route path="/login" component={Login} />

                  {/* Administrador */}

                  <Route exact path="/manage">
                    <ProtectedRoute roles={['Administrador']}>
                        <Users />
                    </ProtectedRoute>
                  </Route>

                  {/* <Route exact path="/manage/dashboard">
                    <ProtectedRoute roles={['Administrador']}>
                        <Dashboard />
                    </ProtectedRoute>
                  </Route> */}

                  <Route exact path="/manage/monitoring">
                    <ProtectedRoute roles={['Administrador']}>
                        <Monitoring />
                    </ProtectedRoute>
                  </Route>

                  <Route exact path="/manage/positions">
                    <ProtectedRoute roles={['Administrador']}>
                        <Positions />
                    </ProtectedRoute>
                  </Route>

                  <ProtectedRoute roles={['Administrador']}>
                    <Route exact path="/manage/workdays" component={Workdays}/>
                  </ProtectedRoute>

                  <Route exact path="/manage/branches">
                    <ProtectedRoute roles={['Administrador']}>
                        <Branches />
                    </ProtectedRoute>
                  </Route>

                  <Route exact path="/manage/services">
                    <ProtectedRoute roles={['Administrador']}>
                        <Services />
                    </ProtectedRoute>
                  </Route>

                  <Route exact path="/manage/users">
                    <ProtectedRoute roles={['Administrador']}>
                        <Users />
                    </ProtectedRoute>
                  </Route>

                  <Route exact path="/manage/reports">
                    <ProtectedRoute roles={['Administrador']}>
                        <Reports />
                    </ProtectedRoute>
                  </Route>

                  {/* Operador */}
                  <Route exact path="/operador">
                    <ProtectedRoute roles={['Operador']}>
                        <ServicePanel />
                    </ProtectedRoute>
                  </Route>

                  {/* Cliente (sin cuenta) */}
                  <Route path="/turn" component={RequestTurn} />
                  <Route path="/turn/request" component={RequestTurn} />
                  <Route path="/turn/me" component={MyTurn} />

                  {/* <Route exact path="/turn/request">
                    <ProtectedRoute roles={['Cliente']}>
                        <RequestTurn />
                    </ProtectedRoute>
                  </Route>

                  <Route exact path="/turn/me">
                    <ProtectedRoute roles={['Cliente']}>
                        <MyTurn />
                    </ProtectedRoute>
                  </Route> */}

                  {/* Pantalla pública */}
                  <Route path="/room" component={RoomScreen} />

                  <Route exact path="/"><Redirect to="/login" /></Route>
                
                  
              </IonRouterOutlet>
            </IonReactRouter>
            
            <Debug/>
        
        </ToastProvider>
      </AuthProvider>

    </IonApp>
  );
};

export default App;
