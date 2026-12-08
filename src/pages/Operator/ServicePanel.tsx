// src/pages/operador/PanelAtencion.tsx
// Vista responsive: sidebar en escritorio, encabezado oscuro en móvil.
import { IonButton, IonContent, IonPage, useIonRouter } from '@ionic/react';
import { useState, useEffect } from 'react';

import { Model as ModelJornada } from '../../app/db/models/jornadas';
import { Model as ModelTurno } from '../../app/db/models/turnos';
import { useAuth } from '../../auth/useAuth';
import SideLayout from '../../components/SideLayout';
import type { NavItem } from '../../components/SideLayout';


const operadorNav: NavItem[] = [
  { label: 'Panel de Turnos', to: '/operador' },
  { label: 'Historial', to: '/operador/historial' },
  // { label: 'Mi perfil', to: '/operador/perfil' },
];

interface JornadaPuesto {
  id: number; // ID Jornada
  nombre_jornada: string;
  puesto_id: number;
  nombre_puesto: string;
  hora_inicio: string;
  hora_fin: string;
  sucursal_id: number;
  nombre_sucursal: string;
}

interface TurnoResumen {
  id: number;
  turno: string;
  tipo: string;
  estado: string;
  fecha_turno: string;
}

interface ResumenTurnosJornada {
  atendidos_hoy: number;
  promedio_tiempo: string;
  en_espera: number;
  cola: TurnoResumen[];
  atendiendo: null,
}

const PanelAtencion: React.FC = () => {

  const history = useIonRouter();

  const { user, isAuthenticated, logout } = useAuth(); // hasRole

  // console.log("user?.id", user?.id);
  // console.log("user?.rol", user?.rol);
  // console.log("isAuthenticated", isAuthenticated);
  // console.log("hasRole", hasRole);

  const [jornada, setJornada] = useState<JornadaPuesto | null>(null);
  const [turnos, setTurnos] = useState<ResumenTurnosJornada | null>();

  const cargarJornada = async () => {
    try {
      if (!user?.id) return;
      const dataJornada = await ModelJornada.getDataByOperator(user.id);
      // console.log("dataJornada", dataJornada);
      setJornada(dataJornada);
    } catch (error) {
      console.error('Error al cargar los datos:', error);
    }
  };

  const cargarTurnos = async () => {
    try {
      if (!jornada?.id) return;
      if((jornada?.id ?? 0) > 0){
          const turns = await ModelTurno.getAllTurnsByJornada(jornada.id);
          console.log("turns", turns);
          setTurnos(turns);
      }
    } catch (error) {
      console.error('Error al cargar los datos:', error);
    }
  };

  

  useEffect(() => {
    const loadJornada = async () => {
      await cargarJornada();
    };

    if (!isAuthenticated || !user?.id) return;
    void loadJornada();

    // console.log("jornada", jornada);

  }, [isAuthenticated, user?.id]);


  useEffect(() => {
    const loadTurns = async () => {
      await cargarTurnos();
    };

    void loadTurns();

  }, [turnos]);

  // TODO: conectar con el estado real del turno en curso
  const actual = { codigo: 'G-043', tipo: 'Atención general', tiempo: '04:12' };

  const llamarSiguiente = async () => {

    const firstTurno = turnos?.cola.at(0);
    console.log("firstTurno", firstTurno);
    // if(firstTurno?.id){
    //   const callTurn = await ModelTurno.update(firstTurno?.id, {
    //     estado: 'llamado',
    //     puesto_id: jornada?.puesto_id 
    //   });
    //   console.log("callTurn", callTurn);
    // }

  } 

  return (
    <IonPage>
      <IonContent className="on-content">
        {/* Encabezado móvil */}

        { user?.id && (

          <>

            <div className="on-op-mobile-head">
              <span></span>
              <div>
                <strong>{jornada?.nombre_sucursal}</strong>
                { jornada?.id && ( <span>{jornada?.nombre_jornada} . {jornada?.nombre_puesto}</span> ) }
                <br/><span className="on-live">● {user?.correo_electronico}</span>
              </div>
              
            </div>

            { jornada?.id ? (
              <SideLayout
                items={operadorNav}
                activePath="/operador"
                user={{ name: user?.correo_electronico ?? '', role: 'Operador/a · '+jornada?.nombre_puesto }}
                userOnTop
              >
                <div className="on-main">
                  {/* Encabezado escritorio */}
                  <div className="on-main__head on-op-desktop-head">
                    <div>
                      <h1 className="on-h1">Panel de atención</h1>
                      <p className="on-sub">Jornada de la mañana · Atención general</p>
                    </div>
                    <span style={{ color: 'var(--on-green-text)', fontWeight: 600 }}>● Conectada</span>
                  </div>

                  <div className="on-stats3">
                    <div className="on-stat">
                      <span className="on-only-mobile">Atendidos</span>
                      <span className="on-op-desktop-only">Atendidos hoy</span>
                      <strong>{turnos?.atendidos_hoy}</strong>
                    </div>
                    <div className="on-stat">
                      <span className="on-only-mobile">Promedio</span>
                      <span className="on-op-desktop-only">Tiempo promedio</span>
                      <strong>{turnos?.promedio_tiempo}</strong>
                    </div>
                    <div className="on-stat">
                      <span className="on-only-mobile">En cola</span>
                      <span className="on-op-desktop-only">En espera</span>
                      <strong>{turnos?.en_espera}</strong>
                    </div>
                  </div>

                  <div className="on-op-grid">
                    {/* Turno actual */}

                    {turnos?.atendiendo && (
                      <div className="on-card on-current">
                        <div className="on-current__top">
                          <span className="on-badge on-badge--green" style={{ fontSize: 15, padding: '6px 16px' }}>
                            En atención
                          </span>
                          <span className="on-current__timer">{actual.tiempo}</span>
                        </div>
                        <div className="on-current__label">Turno actual</div>
                        <div className="on-current__num">{actual.codigo}</div>
                        <div className="on-current__tipo">{actual.tipo}</div>

                        <div className="on-actions3">
                          <IonButton className="on-btn on-btn--outline">
                            <span className="on-op-desktop-only">Repetir llamado</span>
                            <span className="on-only-mobile">Repetir</span>
                          </IonButton>
                          <IonButton className="on-btn on-btn--warn">Pausar</IonButton>
                          <IonButton className="on-btn on-btn--danger">Finalizar</IonButton>
                        </div>

                        <div className="on-op-desktop-only">
                          <IonButton className="on-btn on-btn--primary on-btn--block on-btn--lg" onClick={llamarSiguiente}>
                            Llamar siguiente turno
                          </IonButton>
                        </div>
                      </div>
                    )}
                    

                    {/* Cola */}
                    <div className="on-card on-queue--card">
                      <div className="on-queue__head">
                        <h2>
                          <span className="on-op-desktop-only">En espera</span>
                          <span className="on-only-mobile">Siguientes</span>
                        </h2>
                        <span className="on-muted">
                          <span className="on-only-mobile">{turnos?.cola.length} en espera</span>
                          <span className="on-op-desktop-only">{turnos?.cola.length} turnos</span>
                        </span>
                      </div>
                      <div className="on-queue">
                        {turnos?.cola.map((t) => (
                          <div className="on-queue__item" key={t.id}>
                            <span className="code">{t.turno}</span>
                            <span className="tipo">{t.tipo}</span>
                            <span className="min">{2} min</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Botón fijo móvil */}
                  <div className="on-only-mobile on-op-sticky">
                    <IonButton className="on-btn on-btn--primary on-btn--block on-btn--lg">
                      Llamar siguiente turno
                    </IonButton>
                  </div>
                </div>
              </SideLayout>
            ) : (
              <div className="on-tipo--empty">
                <span>No tiene puesto asignado en jornadas activas actualmente</span>
                <button className="on-empty__logout" onClick={async () => {
                    await logout();
                    history.push('/login', 'root', 'replace');
                  }
                }>
                  Cerrar sesión
                </button>
              </div>
            )}

          </>

        )}

        

        
      </IonContent>
    </IonPage>
  );
};

export default PanelAtencion;
