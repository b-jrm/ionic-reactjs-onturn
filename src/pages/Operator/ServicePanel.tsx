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
  // { label: 'Historial', to: '/operador/historial' },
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
  nombre_cliente?: string;
  documento_cliente?: string;
  estado: string;
  fecha_turno: string;
}

interface ResumenTurnosJornada {
  atendidos_hoy: number;
  promedio_tiempo: string;
  en_espera: number;
  cola: TurnoResumen[];
  atendiendo: TurnoResumen | null,
  llamando: TurnoResumen | null,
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

  const cargarJornada = async () => {
    try {
      if (!user?.id) return;
      const dataJornada = await ModelJornada.getDataByOperator(user.id);
      console.log("dataJornada", dataJornada);
      setJornada(dataJornada);
      if((dataJornada?.id ?? 0) > 0){
          const turns = await ModelTurno.getAllTurnsByJornada(dataJornada.id);
          console.log("dataTurns", turns);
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

  }, []);


  useEffect(() => {
    const loadTurns = async () => {
      await cargarTurnos();
    };

    void loadTurns();

  }, []);

  const logoutOperador = async () => {
    await logout();
    history.push('/login', 'root', 'replace');
  }

  const llamarSiguiente = async () => {

    const firstTurno = turnos?.cola.at(0);
    console.log("firstTurno", firstTurno);
    if(firstTurno?.id){
      const callTurn = await ModelTurno.update(firstTurno?.id, {
        estado: 'llamado',
        puesto_id: jornada?.puesto_id 
      });
      console.log("callTurn", callTurn);
      if(callTurn){
        setTurnos((t) => {
          if (!t) return t;

          return {
            ...t,
            // atendiendo: {
            //   ...firstTurno,
            //   estado: 'llamado'
            // },
            llamando: firstTurno,
            cola: t.cola.filter(
              turno => turno.id !== firstTurno.id
            )
          };
        });
      }
    }

  }

  const atenderLlamado = async () => {

    if(!turnos?.llamando) return;
    
    console.log("turnos?.llamando", turnos?.llamando);
    const attTurn = await ModelTurno.update(turnos?.llamando.id, {
      estado: 'atendiendo'
    });
    console.log("callTurn", attTurn);
    if(attTurn){
      setTurnos((t) => {
        if (!t) return t;
        return {
          ...t,
          en_espera: t.en_espera--,
          atendiendo: t.llamando,
          llamando: null,
        };
      });
    }

  }

  const cancelarLlamado = async () => {

    if(!turnos?.llamando) return;
    
    console.log("turnos?.llamando", turnos?.llamando);
    const noAttTurn = await ModelTurno.update(turnos?.llamando.id, {
      estado: 'cancelarLlamado'
    });
    console.log("noAttTurn", noAttTurn);
    if(noAttTurn){
      setTurnos((t) => {
        if (!t || !t.llamando) return t;
        return {
          ...t,
          atendiendo: null,
          llamando: null,
          en_espera: t.en_espera++,
          cola: [
            ...t.cola,
            t.llamando
          ]
        };
      });
    }

  }

  const finalizarTurno = async () => {

    if(!turnos?.atendiendo) return;
    
    console.log("turnos?.llamando", turnos?.atendiendo);
    const attentTurn = await ModelTurno.update(turnos?.atendiendo.id, {
      estado: 'finalizado'
    });
    console.log("attentTurn", attentTurn);
    if(attentTurn){
      setTurnos((t) => {
        if (!t || !t.llamando) return t;
        return {
          ...t,
          atendiendo: null,
          llamando: null,
          atendidos_hoy: t.atendidos_hoy++,
        };
      });
    }

  }

  // const mostrarEstados = async () => {
  //   console.log("jornada", jornada);
  //   console.log("turnos", turnos);
  // }

  return (
    <IonPage>
      <IonContent className="on-content">
        {/* Encabezado móvil */}

        { user?.id ? (

          <>

            <div className="on-op-mobile-head">
              <span></span>
              <div>
                <strong>{jornada?.nombre_sucursal}</strong>
                { jornada?.id && ( <span>{jornada?.nombre_jornada} . {jornada?.nombre_puesto}</span> ) }
                <br/><span className="on-live">● {user?.correo_electronico}</span>
                {/* <br/><IonButton className="on-btn on-btn--warn" onClick={mostrarEstados}>Estado</IonButton> */}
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
                    <span style={{ color: 'var(--on-green-text)', fontWeight: 600 }}>● Conectado/a</span>
                    {/* <IonButton className="on-btn on-btn--warn" onClick={mostrarEstados}>Estado</IonButton> */}
                  </div>

                  <div className="on-stats3">
                    <div className="on-stat">
                      <span className="on-only-mobile">Atendidos</span>
                      <span className="on-op-desktop-only">Atendidos hoy</span>
                      <strong>{turnos?.atendidos_hoy ?? 0}</strong>
                    </div>
                    <div className="on-stat">
                      <span className="on-only-mobile">Promedio</span>
                      <span className="on-op-desktop-only">Tiempo promedio</span>
                      <strong>{turnos?.promedio_tiempo ?? '00:00'}</strong>
                    </div>
                    <div className="on-stat">
                      <span className="on-only-mobile">En cola</span>
                      <span className="on-op-desktop-only">En espera</span>
                      <strong>{turnos?.en_espera ?? 0}</strong>
                    </div>
                  </div>

                  <div className="on-op-grid">

                    {/* Turno actual en llamado */}
                    {turnos?.llamando ? (
                      <div className="on-card on-current">

                        <div className="on-current__top">
                          <span className="on-badge on-badge--green" style={{ fontSize: 15, padding: '6px 16px' }}>
                            En llamado
                          </span>
                          <span className="on-current__timer">{turnos.llamando.fecha_turno}</span>
                        </div>
                        <div className="on-current__label">Turno actual</div>
                        <div className="on-current__num">{turnos.llamando?.turno}</div>
                        <div className="on-current__tipo">{turnos.llamando?.tipo}</div>
                        { turnos.llamando.nombre_cliente?.length ? (<div className="on-current__cliente">{turnos.llamando.nombre_cliente} - N°{turnos.llamando.documento_cliente}</div>) : (<></>) }

                        <div className="on-actions3">
                          <IonButton className="on-btn on-btn--warn" onClick={atenderLlamado}>Atender Turno</IonButton>
                          <IonButton className="on-btn on-btn--danger" onClick={cancelarLlamado}>Sin respuesta</IonButton>
                        </div>

                      </div>
                    ) : (
                      <></>
                    )}

                    {/* Turno actual en atención */}
                    {turnos?.atendiendo ? (
                      <div className="on-card on-current">

                        <div className="on-current__top">
                          <span className="on-badge on-badge--green" style={{ fontSize: 15, padding: '6px 16px' }}>
                            En atención
                          </span>
                          <span className="on-current__timer">{turnos.atendiendo.fecha_turno}</span>
                        </div>
                        <div className="on-current__label">Turno actual</div>
                        <div className="on-current__num">{turnos?.atendiendo.turno}</div>
                        <div className="on-current__tipo">{turnos.atendiendo.tipo}</div>
                        { turnos.atendiendo.nombre_cliente?.length ? (<div className="on-current__cliente">{turnos.atendiendo.nombre_cliente} - N°{turnos.atendiendo.documento_cliente}</div>) : (<></>) }

                        <div className="on-actions3">
                          {/* <IonButton className="on-btn on-btn--outline">
                            <span className="on-op-desktop-only">Repetir llamado</span>
                            <span className="on-only-mobile">Repetir</span>
                          </IonButton> */}
                          {/* <IonButton className="on-btn on-btn--warn">Pausar</IonButton> */}
                          <IonButton className="on-btn on-btn--primary" onClick={finalizarTurno}>Finalizar</IonButton>
                        </div>

                      </div>
                    ) : (<></>)}
                    
                    {/* Cola */}
                    <div className="on-card on-queue--card">
                      <div className="on-queue__head">
                        <h2>
                          <span className="on-op-desktop-only">En espera</span>
                          <span className="on-only-mobile">Siguientes</span>
                        </h2>
                        <span className="on-muted">
                          <span className="on-only-mobile">{turnos?.cola.length ?? 0} en espera</span>
                          <span className="on-op-desktop-only">{turnos?.cola.length ?? 0} turnos</span>
                        </span>
                      </div>
                      <div className="on-queue">
                        {turnos?.cola.map((t) => (
                          <div className="on-queue__item" key={t.id}>
                            <span className="code">{t.turno}</span>
                            <span className="tipo">{t.tipo}</span>
                            { t.nombre_cliente?.length ? (<small className="cliente">{t.nombre_cliente} - N°{t.documento_cliente}</small>) : (<></>) }
                            <span className="min">{2} min</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {turnos?.cola.length ? (
                    <div className="on-only-mobile on-op-sticky">
                      {/* Botón fijo móvil */}
                      <IonButton className="on-btn on-btn--primary on-btn--block on-btn--lg" onClick={llamarSiguiente}>
                        Llamar siguiente turno
                      </IonButton>
                    </div>
                  ) : (
                    <div className="on-tipo--empty">
                      <span>No hay turnos de atención en este momento</span>
                    </div>
                  )}
                  
                </div>
              </SideLayout>
            ) : (
              <div className="on-tipo--empty">
                <span>No tiene puesto asignado en jornadas activas actualmente</span>
                <button className="on-empty__logout" onClick={logoutOperador}>
                  Cerrar sesión
                </button>
              </div>
            )}

          </>

        ) : (
          <></>
        )}

        

        
      </IonContent>
    </IonPage>
  );
};

export default PanelAtencion;
