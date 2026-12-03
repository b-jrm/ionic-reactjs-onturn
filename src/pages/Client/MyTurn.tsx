// src/pages/cliente/MiTurno.tsx
import { IonButton, IonContent, IonPage, IonToggle } from '@ionic/react';
import { useEffect, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';

import { Model as ModelTipo } from '../../app/db/models/tipos';
import { Model as ModelTurno } from '../../app/db/models/turnos';
import { Storage } from '../../utils/Storage';

interface TurnData {
  id: number;
  secuencia: string;
  fecha: string;
  estado: string;
  fecha_inicio: string;
  fecha_llamado: string | null;
  fecha_atencion: string | null;
  fecha_finalizado: string | null;
  tipo_id: number;
  jornada_id: number;
  puesto_id: number | null;
  cliente_id: number;
  activo: number;
};

interface TipoData {
  id: number;
  nombre: string;
  prefijo: string;
  descripcion: string;
}

const MiTurno: React.FC = () => {

  // const history = useIonRouter();

  const [avisar, setAvisar] = useState(true);
  const [turn, setTurn] = useState<TurnData | null>(null);
  const [tipo, setTipo] = useState<TipoData | null>(null);

  const location = useLocation();
  const history = useHistory();

  useEffect(() => {

    let cancelled = false;

    const validateTurn = async (): Promise<void> => {

      try {

        // 1. Obtener ID desde URL
        const params = new URLSearchParams(location.search);
        const urlId = Number(params.get('turn'));

        let validTurn: TurnData | null = null;

        // 2. Validar turno recibido por URL
        if (urlId > 0) {
          console.log('Validando turno URL:', urlId);
          validTurn = await ModelTurno.getValidForClient(urlId);
        }

        // 3. Si no es válido, consultar localStorage
        if (!validTurn) {

          const storageId = Number(
            Storage.get<number>('client.turn.id')
          );

          if (storageId > 0 && storageId !== urlId) {
            console.log('Validando turno Storage:', storageId);
            validTurn = await ModelTurno.getValidForClient(storageId);
          }

        }

        // 4. Si no existe ningún turno válido
        if (!validTurn) {

          Storage.remove('client.turn.id');

          if (!cancelled) history.replace('/turn/request');
          
          return;
        }

        // 5. Cargar turno válido
        if (!cancelled) {

          setTurn(validTurn);
          // Mantener referencia del turno activo
          Storage.set('client.turn.id', validTurn.id);
          console.log('Turno válido:', validTurn);

          const dataTipo = await ModelTipo.getById(validTurn.tipo_id);
          console.log("dataTipo",dataTipo);
          setTipo(dataTipo);
          console.log("tipo",tipo);

        }

      } catch (error) {

        console.error('Error validando turno:', error);
        if (!cancelled) history.replace('/turn/request');

      }

    };

    void validateTurn();

    return () => {
      cancelled = true
    };

  }, [location.search, history]);

  console.log("turn",turn);
  
  // TODO: reemplazar con datos reales (API / websocket)
  const turno = {
    numero: 'G-042',
    tipo: 'Atención general',
    generado: '9:41',
    antesQueTu: 5,
    esperaMin: 12,
    atendiendo: { numero: 'G-037', puesto: 'Puesto 2' },
    estado: 'En espera',
  };

  return (
    <IonPage>
      <IonContent className="on-content">
        <div className="on-mobile" style={{ minHeight: '100%' }}>
          <div className="on-mobile__top">
            <strong>Onturn</strong>
            <span className="on-badge on-badge--gray" style={{ padding: '10px 18px', fontSize: 15 }}>
              {turn?.estado}
            </span>
          </div>

          <div>
            <div className="on-muted" style={{ fontSize: 16 }}>Tu turno</div>
            <h1 className="on-h1" style={{ fontSize: 30 }}>{tipo?.nombre}</h1>
          </div>

          <div className="on-ticket">
            <small>NÚMERO DE TURNO</small>
            <div className="on-ticket__num">{tipo?.prefijo}-{String(turn?.secuencia).padStart(3, '0')}</div>
            <div className="on-ticket__time">Generado hoy a las {turn?.fecha_inicio.split(' ')[1].substring(0, 5)}</div>
          </div>

          <div className="on-two">
            <div className="on-box">
              <span>Antes que tú</span>
              <strong>{turno.antesQueTu}</strong>
            </div>
            <div className="on-box">
              <span>Espera aprox.</span>
              <strong>{turno.esperaMin} min</strong>
            </div>
          </div>

          <div className="on-box on-box--row">
            <div className="tag">{turno.atendiendo.numero}</div>
            <div>
              <span>Atendiendo ahora</span>
              <strong>{turno.atendiendo.puesto}</strong>
            </div>
          </div>

          <div className="on-box on-box--toggle">
            <div>
              <strong>Avisarme cuando falten 2</strong>
              <span>Notificación en este dispositivo</span>
            </div>
            <IonToggle
              className="on-toggle"
              checked={avisar}
              onIonChange={(e) => setAvisar(e.detail.checked)}
            />
          </div>

          <div className="on-grow" />

          <IonButton className="on-btn on-btn--outline on-btn--block" onClick={() => history.push('/sala')}>
            Ver pantalla de sala
          </IonButton>
          <IonButton className="on-btn on-btn--danger on-btn--block" onClick={() => history.push('/turno/solicitar')}>
            Cancelar turno
          </IonButton>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default MiTurno;
