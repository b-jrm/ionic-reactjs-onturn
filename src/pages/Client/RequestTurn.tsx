// src/pages/cliente/SolicitarTurno.tsx
import { IonButton, IonContent, IonPage, IonSelect, IonSelectOption, IonInput, useIonRouter } from '@ionic/react';
import { useState, useEffect, useRef } from 'react';

import { Model as ModelClient } from '../../app/db/models/clientes';
import { Model as ModelJornada } from '../../app/db/models/jornadas';
import { Model as ModelSucursal } from '../../app/db/models/sucursales';
import { Model as ModelTipo } from '../../app/db/models/tipos';
import { Model as ModelTurno } from '../../app/db/models/turnos';
import { useToast } from '../../context/useToast';
import { Storage } from '../../utils/Storage';
// import { inputValue } from '../../utils/ionValue';

// const TIPOS = [
//   { letra: 'G', nombre: 'Atención general', desc: 'Consultas y trámites básicos' },
//   { letra: 'C', nombre: 'Caja y pagos', desc: 'Pagos y recaudos' },
//   { letra: 'A', nombre: 'Asesoría comercial', desc: 'Productos y planes' },
//   { letra: 'R', nombre: 'Reclamos y PQRS', desc: 'Quejas y sugerencias' },
//   { letra: 'P', nombre: 'Atención prioritaria', desc: 'Adultos mayores y embarazadas' },
//   { letra: 'T', nombre: 'Cita agendada', desc: 'Ya reservaste cita' },
// ];

interface Jornada {
  id: number;
  nombre: string;
  tipos: number[];
}

const VACIAJORNADA: Jornada = { id: 0, nombre: '', tipos: [] };

interface DataForeign {
  id: number;
  nombre: string;
}

interface DataForeignTurn {
  id: number;
  nombre: string;
  prefijo: string;
  descripcion?: string;
}

interface TurnFormData {
  tipo_id: number;
  documento: string;
  nombres: string;
  apellidos: string;
  sucursal_id: number;
  jornada_id: number;
  cliente_id: number;
  estado: string;
};

const VACIA: TurnFormData = {
  tipo_id: 0,
  documento: '',
  nombres: '',
  apellidos: '',
  sucursal_id: 0,
  jornada_id: 0,
  cliente_id: 0,
  estado: 'creado',
};

interface DataClient {
  id: number;
  nombres: string;
  apellidos: string;
  documento: string;
}

const SolicitarTurno: React.FC = () => {

  const { showToast } = useToast();

  const history = useIonRouter();

  const [tipos, setTipos] = useState<DataForeignTurn[]>([]);
  const [cliente, setCliente] = useState<DataClient>({id: 0, nombres: '', apellidos: '', documento: ''});
  const [sucursales, setSucursales] = useState<DataForeign[]>([]);

  const [sucursal, setSucursal] = useState<DataForeign>({id: 0, nombre: ''});
  const [jornada, setJornada] = useState<Jornada | null>(VACIAJORNADA);

  const [form, setForm] = useState<TurnFormData>(VACIA);

  const focusForm = async () => {
    await inputDocRef.current?.setFocus();
    inputDocRef.current?.getInputElement().then((element) => {
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    });
  };

  const inputDocRef = useRef<HTMLIonInputElement>(null)
  // const [error, setError] = useState('');

  // const [seleccion, setSeleccion] = useState(TIPOS[0]);
  // const [celular, setCelular] = useState('');

  const cargarData = async () => {
    try {
      const dataTipos = await ModelTipo.getAll("tipo_id AS id, nombre, prefijo, descripcion");
      console.log("dataTipos", dataTipos);
      setTipos( dataTipos );
      const dataSucursales = await ModelSucursal.getAll("sucursal_id AS id, (nombre || ' (' || ciudad || ')') AS nombre");
      console.log("dataSucursales", dataSucursales);
      setSucursales( dataSucursales );
    } catch (error) {
      console.error('Error al cargar los datos:', error);
    }
  };

  useEffect(() => {
    const cargar = async () => {
      await cargarData();
    };
    void cargar();
  }, []);

  const setCampo = async <K extends keyof TurnFormData>(campo: K, valor: TurnFormData[K]) => {

    if( campo === 'documento' && String(valor).trim().length >= 10 ){
      // Validar existencia del cliente en base de datos
      const dataClient = await ModelClient.getByDocument(String(valor));
      if(Number(dataClient?.id) > 0 && dataClient?.nombres && dataClient.apellidos){
        setCliente(dataClient);
        setForm((f) => ({ ...f, cliente_id: dataClient?.id, nombres: dataClient.nombres, apellidos: dataClient.apellidos }));
      }else{
        setCliente({id: 0, nombres: '', apellidos: '', documento: ''});
      }
    }
    
    setForm((f) => ({ ...f, [campo]: valor }));

  }



  useEffect(() => {
    const cargarJornada = async (idSucursal: number) => {
      try {
        // console.log("idSucursal",idSucursal);
        const dataJornada = await ModelJornada.getActiveUniqueBySucursal(idSucursal);
        console.log("dataJornada", dataJornada);
        setJornada(dataJornada);
        if(dataJornada?.id && dataJornada.tipos){
          const dataTipos = await ModelTipo.getTypeFilter(dataJornada.tipos);
          console.log("dataTipos", dataTipos);
          setCampo("jornada_id", dataJornada.id);
          setTipos( dataTipos );
        }else{
          setTipos([]);
        }
      } catch (error) {
        console.error('Error al cargar jornada:', error);
        setJornada(VACIAJORNADA);
      }
    };
    const cargar = async () => await cargarJornada(sucursal.id);
    void cargar();
  }, [sucursal]);

  const ahora = new Date();
  const fecha = ahora.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
  const hora = ahora.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: false });
  const fechaTxt = fecha.charAt(0).toUpperCase() + fecha.slice(1);

  const getAppointment = async () => {

    console.log("getAppointment.form",form);

    const valErrors = [];
    if( !form.jornada_id || isNaN(Number(form.jornada_id)) || (!isNaN(Number(form.jornada_id)) && Number(form.jornada_id) <= 0) ) valErrors.push("Jornada");
    if( !form.sucursal_id || isNaN(Number(form.sucursal_id)) || (!isNaN(Number(form.sucursal_id)) && Number(form.sucursal_id) <= 0) ) valErrors.push("Sucursal");
    if( !form.tipo_id || isNaN(Number(form.tipo_id)) || (!isNaN(Number(form.tipo_id)) && Number(form.tipo_id) <= 0) ) valErrors.push("Tipo de atención");
    if( !form.documento ) valErrors.push("Documento");
    if( !form.nombres?.trim() ) valErrors.push("Nombres");
    // if( !form.apellidos?.trim() ) valErrors.push("Apellidos");

    if( valErrors.length > 0 ){
      // setError("Corrigue los datos: "+valErrors.join(","));
      showToast('['+valErrors.join(", ")+']'+(valErrors.length > 1 ? ' No son validos' : ' No es valido'), 'warning');
      return;
    }

    const createdId = await ModelTurno.create(form);
    console.log("turno.createdId", createdId);

    if( createdId > 0 ){

      Storage.set('client.turn.id', String(createdId));

      // const turnId = Storage.get('client.turn.id');
      // Storage.remove('client.turn.id'); // Para eliminar si ya no es valido o activo
      
      // Para pasar datos a la siguiente vista usa query params o un estado global:
      // history.push(`/turno/mi-turno?tipo=${seleccion.letra}&celular=${celular}`);
      // history.push('/turn/me');
      history.push(`/turn/me?turn=${createdId}`);

      /*

        // enviar a turn/me
        history.push('/turn/me', {
          turnoId: createdId
        });

        // recibir en turn/me
        import { useLocation } from 'react-router-dom';

        const location = useLocation<{
          turnoId: number;
        }>();

        const turnoId = location.state?.turnoId;
      */

    }
    
  };

  return (
    <IonPage>
      <IonContent className="on-content" scrollY={true}>
        <div className="on-kiosk">
          <header className="on-topbar">
            <strong>Onturn</strong>

            <div className="on-field">
              <span>{fechaTxt} · {hora} · {jornada?.nombre}</span>
              <label className="on-label">Sucursal</label>
              <IonSelect
                  placeholder="Seleccionar Sucursal"
                  interface="popover"
                  value={form.sucursal_id}
                  onIonChange={(e) => {
                      const currentSucursal = sucursales.find(s => s.id === Number(e.detail.value));
                      setSucursal({id: Number(e.detail.value), nombre: currentSucursal?.nombre ?? ''});
                      setCampo('sucursal_id', Number(e.detail.value));
                      setCampo('documento', '');
                      setCampo('nombres', '');
                      setCampo('apellidos', '');
                      setCampo('tipo_id', 0);
                      setCampo('jornada_id', 0);
                    }
                  }
              >
                  {sucursales.map((s) => (
                    <IonSelectOption key={s.id} value={s.id}>{s.nombre}</IonSelectOption>
                  ))}
              </IonSelect>
            </div>

          </header>

          <section className="on-kiosk__body">
            <h1>¿Qué tipo de atención necesitas?</h1>
            <p className="on-sub" style={{ fontSize: 17 }}>
              Elige una opción para recibir tu turno. No necesitas registrarte.
            </p>

              {tipos.length > 0 ? (
                <>
                  <div className="on-tipos">
                    {
                      tipos.map((t) => (

                        <button
                          key={t.id}
                          className={`on-tipo ${form.tipo_id === t.id ? 'is-selected' : ''}`}
                          onClick={() => {
                            setCampo('tipo_id', t.id);
                            focusForm();
                          }}
                        >
                          <div className="on-tipo__letter">{t.prefijo}</div>
                          <div>
                            <strong>{t.nombre}</strong>
                            <span>{t.descripcion}</span>
                          </div>
                        </button>
                      ))
                    }
                  </div>
                  { form.sucursal_id && form.jornada_id && form.tipo_id ? (
                    <div className="on-card">
                      <div className="on-grid--form on-field">
                        <div className="on-field">
                          <label className="on-label">Número de documento <span className="on-required-input">*</span></label>
                          <IonInput
                              inputMode="numeric"
                              ref={inputDocRef}
                              maxlength={10}
                              className="on-input"
                              placeholder="Identificación (*)"
                              value={form.documento}
                              onIonInput={(e) => setCampo('documento', e.detail.value ?? '')}
                          />
                        </div>
                        { form.documento.trim().length >= 10 && cliente.id === 0 && (
                          <>
                            <div className="on-field">
                              <label className="on-label">Nombres <span className="on-required-input">*</span></label>
                              <IonInput
                                  type="text"
                                  className="on-input"
                                  placeholder="Nombres (*)"
                                  value={form.nombres}
                                  onIonInput={(e) => setCampo('nombres', e.detail.value ?? '')}
                              />
                            </div>
                            <div className="on-field">
                              <label className="on-label">Apellidos</label>
                              <IonInput
                                  type="text"
                                  className="on-input"
                                  placeholder="Apellidos (Opcional)"
                                  value={form.apellidos}
                                  onIonInput={(e) => setCampo('apellidos', e.detail.value ?? '')}
                              />
                            </div>
                          </>
                        )}
                        
                      </div>
                    </div>
                  ) : (
                    <div></div>
                  )}
                </>
              ) : (
                <div className="on-tipo--empty">
                  <span>Seleccione una sucursal para ver los servicios de atención disponibles</span>
                  <span className="on-tipo--empty-text">Version de pruebas - En produccion la sucursal ya esta asignada y oculta para la pantalla del cliente</span>
                </div>
              )}

          </section>

          <footer className="on-footbar">
            <div className="on-footbar__sel">
              Seleccionaste: <b>{tipos.find(t => t.id === form.tipo_id)?.nombre}</b>
            </div>
            <div className="on-footbar__right">
              {/* <div>
                <label className="on-label">Celular (opcional)</label>
                <IonInput
                  className="on-input"
                  type="tel"
                  inputmode="tel"
                  placeholder="300 000 0000"
                  value={celular}
                  onIonInput={(e) => setCelular(inputValue(e))}
                />
              </div> */}
              <IonButton className="on-btn on-btn--primary on-btn--lg"
                disabled={!form.sucursal_id || !form.jornada_id || !form.tipo_id || form.documento.length === 0 || form.nombres?.length === 0}
                onClick={getAppointment}>
                Obtener turno
              </IonButton>
            </div>
          </footer>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default SolicitarTurno;
