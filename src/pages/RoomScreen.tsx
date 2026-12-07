// src/pages/SalaDisplay.tsx
// Pantalla pública de sala (TV / monitor)
import { IonContent, IonPage, IonInput, IonButton } from '@ionic/react';
import { useEffect, useState } from 'react';

import { Model as ModelScreen } from '../app/db/models/screens';
import { useToast } from '../context/useToast';
import { Storage } from '../utils/Storage';
import { inputValue } from '../utils/ionValue';

const ULTIMOS = [
  { turno: 'C-018', puesto: 'Puesto 1' },
  { turno: 'A-009', puesto: 'Puesto 4' },
  { turno: 'G-042', puesto: 'Puesto 2' },
  { turno: 'P-004', puesto: 'Puesto 5' },
];

const COLAS = [
  { letra: 'G', espera: 6 },
  { letra: 'C', espera: 3 },
  { letra: 'A', espera: 4 },
  { letra: 'R', espera: 2 },
  { letra: 'P', espera: 1 },
];

interface ScreenData {
  id: number;
  nombre: string;
  fecha: string;
  // code: string;
  jornada_id: number;
  nombre_jornada?: string;
  token: string;
  ultima_conexion: string;
  activo: number;
}

interface TurnsData {
  id: number;
  fecha: string;
  turno: string;
  enAtencion: boolean;
  enPuesto: string;
}

const SalaDisplay: React.FC = () => {

  const { showToast } = useToast();

  const [hora, setHora] = useState(new Date());
  const [code, setCode] = useState<string>('');
  const [screen, setScreen] = useState<ScreenData>();
  const [turnos, setTurnos] = useState<TurnsData[]>();
  
  const loadScreen = async (cancelled: boolean): Promise<void> => {
    try {

      // 1. Consultar localStorage
      const storageDeviceID = Storage.get<string>('screen.device')

      if ((storageDeviceID?.length ?? 0) > 0) {
        console.log('Validando pantalla Storage:', storageDeviceID);
        const dataScreen = await ModelScreen.getJornadaByScreen(storageDeviceID ?? '');
        console.log("storageDevice.dataScreen", dataScreen);
        if(!dataScreen?.id){
          // Si no existe una pantalla válida
          Storage.remove('screen.device');
          // if (!cancelled) history.replace('/turn/request');
          return;
        }

        if(!cancelled && dataScreen.id > 0){
          
          setScreen(dataScreen);
          console.log("screen", screen);
          
          const dataTurnos = await ModelScreen.getTurnsByJornada(dataScreen.jornada_id);
          console.log("dataTurnos", dataTurnos);
          if(dataTurnos?.length) setTurnos(dataTurnos);
          console.log("turnos", turnos);
          
          // const dataSequences = await ModelTurno.allSequence({ jornada_id: dataScreen.jornada_id });
          // // console.log("dataSequences.init",dataSequences);
          // setSequences(dataSequences);

        }
      }

      return;
      
    } catch (error) {

      console.error('Error validando pantalla:', error);

    }
  }

  useEffect(() => {

    let cancelled = false;

    const init = async () => {
      await loadScreen(cancelled);
    }

    void init();

    return () => {
      cancelled = true
    };

  }, []);
  
  const ingresar = async () => {
    let isScreenSync = false;
    if(code.length > 0)
      isScreenSync = await ModelScreen.getValidateCode(code);
    console.log("isScreenSync", isScreenSync);
    if( !isScreenSync ){
      showToast('Denegado, Consulte con el administrador', 'danger');
      return;
    }

    Storage.set('screen.device', code);

    let cancelled = false;
    void loadScreen(cancelled);
    return () => {
      cancelled = true
    };

  };

  // TODO: alimentar con websocket; al cambiar `llamando` se activa la animación
  const llamando = { turno: 'G-043', puesto: 'Puesto 3', tipo: 'Atención general' };

  useEffect(() => {
    const id = setInterval(() => setHora(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const horaTxt = hora.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: false });

  return (
    <IonPage>
      <IonContent className="on-content" scrollY={false}>
        <div className="on-tv">
          <header className="on-tv__head">
            <strong>Room Screen</strong>
            <span className="on-tv__clock">{horaTxt}</span>
          </header>

          {screen?.id ? (
            <>
              <section className="on-tv__main">
                <div className="on-tv__now is-calling">
                  <small>LLAMANDO AHORA</small>
                  <div className="on-tv__num">{llamando.turno}</div>
                  <div className="on-tv__now-foot">
                    <div>
                      <span>Pasa al</span>
                      <strong>{llamando.puesto}</strong>
                    </div>
                    <em>{llamando.tipo}</em>
                  </div>
                </div>

                <div className="on-tv__last">
                  <h3>ÚLTIMOS LLAMADOS</h3>
                  <div className="on-tv__list">
                    {ULTIMOS.map((u) => (
                      <div className="on-tv__item" key={u.turno}>
                        <b>{u.turno}</b>
                        <span>{u.puesto}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <footer className="on-tv__queues">
                {COLAS.map((c) => (
                  <div className="on-tv__q" key={c.letra}>
                    <b>{c.letra}</b> · {c.espera} en espera
                  </div>
                ))}
              </footer>
            </>
          ) : (
            <section className="on-sync-screen__form">
              <div className="on-field">
                <label className="on-label">Acceso a sala</label>
                <IonInput
                  className="on-input"
                  placeholder="Código"
                  value={code}
                  onIonInput={(e) => { setCode(inputValue(e)) }}
                />
                <IonButton className="on-btn on-btn--primary on-btn--block" onClick={ingresar}>
                  Sincronizar
                </IonButton>
              </div>
            </section>
          )}
          
        </div>
      </IonContent>
    </IonPage>
  );
};

export default SalaDisplay;
