import { sqliteService } from '../sqlite.service';

import { Model as ModelClient } from './clientes';
/**
 * Modelo de datos de un turno.
 */
export interface Turno {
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
}

export interface TurnoJornada {
  id: number; // ID Turno
  turno: string;
  turnos: number[];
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
  atendiendo: TurnoResumen | null;
  llamando: TurnoResumen | null;
}

/**
 * Datos necesarios para crear un Turno.
 */
export interface TurnoCreate {
  // secuencia: string;
  // fecha: string | null;
  estado: string;
  jornada_id: number;
  sucursal_id: number;
  tipo_id: number;
  documento: string;
  nombres: string;
  apellidos: string;
  cliente_id: number;
}

/**
 * Datos necesarios para validar la siguiente secuencia de turnos.
 */
export interface SequenceFilter {
  jornada_id: number;
  sucursal_id?: number;
  tipo_id?: number;
}

/**
 * Datos permitidos para actualizar un Turno.
 */
export interface TurnoUpdate {
  id?: number;
  estado?: string;
  puesto_id?: number;
  activo?: number;
}

/**
 * Servicio CRUD de Turnos.
 */
export class TurnoService {

    protected db: any;

  constructor() {
    this.db = sqliteService;
  }
    /**
   * Obtener todas los puestos.
   */
  async getAll(): Promise<Turno[]> {

    await this.db.init();

    return await this.db.query(
      `SELECT 
        t.turno_id AS id, 
        t.secuencia,
        t.fecha,
        t.estado,
        t.fecha_inicio,
        t.fecha_llamado,
        t.fecha_atencion,
        t.fecha_finalizado,
        t.jornada_id,
        t.puesto_id,
        t.cliente_id,
        t.activo 
      FROM turnos t 
      ` // ORDER BY puesto_id DESC
    );
  }

  /**
   * Obtener puestos activos.
   */
  async getActive(): Promise<Turno[]> {
    await this.db.init();

    return await this.db.query( // <Puesto>
      `SELECT 
        t.turno_id AS id, 
        t.secuencia,
        t.fecha,
        t.estado,
        t.fecha_inicio,
        t.fecha_llamado,
        t.fecha_atencion,
        t.fecha_finalizado,
        t.jornada_id,
        t.puesto_id,
        t.cliente_id,
        t.activo 
      FROM turnos t WHERE t.estado = 1 ORDER BY t.secuencia`
    );
  }

  /**
   * Obtener un puesto por ID.
   */
  async getById(id: number): Promise<Turno | null> {
    await this.db.init();

    const result = await this.db.query(
      `SELECT 
        t.turno_id AS id, 
        t.secuencia,
        t.fecha,
        t.estado,
        t.fecha_inicio,
        t.fecha_llamado,
        t.fecha_atencion,
        t.fecha_finalizado,
        t.jornada_id,
        t.puesto_id,
        t.cliente_id,
        t.tipo_id,
        t.activo 
      FROM turnos t WHERE t.turno_id = ?`,
      [id]
    );

    return result[0] ?? null;
  }

  /**
   * Validar el turno por ID.
   */
  async getValidForClient(id: number): Promise<Turno | null> {
    await this.db.init();

    const now = new Date();
    const numberDay = now.getDay();
    const hour = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const result = await this.db.query(
      `WITH momento AS (
        SELECT
          ? AS hora_actual,
          ? AS dia_actual
      )
      SELECT 
        t.turno_id AS id, 
        t.secuencia,
        t.fecha,
        t.estado,
        t.fecha_inicio,
        t.fecha_llamado,
        t.fecha_atencion,
        t.fecha_finalizado,
        t.jornada_id,
        j.sucursal_id, 
        t.puesto_id,
        t.cliente_id,
        t.tipo_id,
        t.activo 
      FROM turnos t 
        JOIN jornadas j ON j.jornada_id = t.jornada_id AND j.activo = 1 
        JOIN clientes c ON c.cliente_id = t.cliente_id 

      CROSS JOIN momento m

        WHERE
          t.turno_id = ? 
          AND t.activo = 1 
          AND t.fecha_finalizado IS NULL
          AND t.fecha_cancelado IS NULL
          -- Validar día de inicio de la jornada
          AND (
            j.dias LIKE '%' ||  m.dia_actual || '%'
          )
          -- Validar horario
          AND (
            (
              time(j.hora_inicio) < time(j.hora_fin)
              AND time(m.hora_actual)
                BETWEEN time(j.hora_inicio) AND time(j.hora_fin)
            )
            OR
            (
              time(j.hora_inicio) > time(j.hora_fin)
              AND (
                time(m.hora_actual) >= time(j.hora_inicio)
                OR time(m.hora_actual) <= time(j.hora_fin)
              )
            )
          ) 
        `,
      [hour, numberDay, id]
    );

    if(result[0]){
      const allSequences = await this.allSequence({
        jornada_id: result[0].jornada_id,
        sucursal_id: result[0].sucursal_id,
        tipo_id: result[0].tipo_id,
      });
      console.log( "turno.getValidForClient.allSequences", allSequences );
    }

    return result[0] ?? null;
  }

  /**
   * Validar los turnos por ID de jornada.
   */
  async getAllTurnsByJornada(id: number): Promise<ResumenTurnosJornada | null> {
    await this.db.init();

    const now = new Date();
    const numberDay = now.getDay();
    const hour = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const result = await this.db.query(
      `WITH momento AS (
        SELECT
          ? AS hora_actual,
          ? AS dia_actual
      )
      SELECT 
        t.turno_id AS id, 
        tip.prefijo || printf('%03d', t.secuencia) AS turno,
        tip.prefijo,
        t.secuencia,
        tip.nombre AS tipo,
        tip.descripcion,
        t.fecha,
        t.fecha AS fecha_turno,
        t.estado,
        t.fecha_inicio,
        t.fecha_llamado,
        t.fecha_atencion,
        t.fecha_finalizado,
        IFNULL(t.puesto_id, 0) AS puesto_id,
        c.cliente_id,
        c.nombres || ' ' || c.apellidos AS nombre_cliente,
        c.documento AS documento_cliente, 
        (
          CASE
            WHEN t.fecha_llamado IS NOT NULL
              AND t.fecha_finalizado IS NOT NULL
            THEN (
              strftime('%s', t.fecha_finalizado) -
              strftime('%s', t.fecha_llamado)
            )
            ELSE NULL
          END
        ) AS duracion_segundos
      FROM turnos t 
        JOIN tipos tip ON tip.tipo_id = t.tipo_id AND t.activo = 1 
        JOIN jornadas j ON j.jornada_id = t.jornada_id AND j.activo = 1 AND j.jornada_id = ?  
        JOIN clientes c ON c.cliente_id = t.cliente_id 
      CROSS JOIN momento m

        WHERE
          t.activo = 1 
          -- AND t.fecha_finalizado IS NULL 
          AND t.fecha_cancelado IS NULL 
          -- Validar día de inicio de la jornada
          AND (
            j.dias LIKE '%' ||  m.dia_actual || '%'
          )
          -- Validar horario
          AND (
            (
              time(j.hora_inicio) < time(j.hora_fin)
              AND time(m.hora_actual)
                BETWEEN time(j.hora_inicio) AND time(j.hora_fin)
            )
            OR
            (
              time(j.hora_inicio) > time(j.hora_fin)
              AND (
                time(m.hora_actual) >= time(j.hora_inicio)
                OR time(m.hora_actual) <= time(j.hora_fin)
              )
            )
          ) 
        `,
      [hour, numberDay, id]
    );

    console.log("getAllTurnsByJornada.result", result);

    if (!result || result.length === 0) {
      return {
        atendidos_hoy: 0,
        promedio_tiempo: '00:00',
        en_espera: 0,
        cola: [],
        atendiendo: null,
        llamando: null,
      };
    }
    
    // 1. Construir la lista de turnos
    const turnos: TurnoResumen[] = result.filter(
      (r: any) => r.fecha_llamado === null || r.fecha_atencion === null)
      .map((r: any) => ({
        ...r,
        id: r.id,
        turno: `${r.prefijo}${String(r.secuencia).padStart(3, '0')}`,
        estado: r.estado,
        fecha_turno: r.fecha
      })
    );

    // 2. Calcular cantidad de turnos atendidos
    const atendidos = result.filter(
      (r: any) => r.fecha_finalizado !== null
    );

    // 3. Calcular cantidad de turnos en espera
    const enEspera = result.filter(
      (r: any) =>
        r.fecha_finalizado === null &&
        r.fecha_llamado === null && 
        r.fecha_atencion === null
    );

    // 4. Calcular promedio de atención en segundos
    const duraciones = atendidos
      .map((r: any) => Number(r.duracion_segundos))
      .filter((segundos: number) =>
        Number.isFinite(segundos) && segundos >= 0
      );

    const promedioSegundos = duraciones.length > 0
      ? duraciones.reduce(
          (total: number, segundos: number) => total + segundos,
          0
        ) / duraciones.length
      : 0;

    // 5. Convertir promedio a HH:mm
    const minutos = Math.floor(promedioSegundos / 60);

    const promedio = `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
      
    // 6. Obtener el turno actual en atención
    const enAtencion = result.find(
      (r: any) =>
        r.fecha_atencion !== null &&
        r.fecha_llamado !== null && 
        r.fecha_finalizado === null
    );

    const enLlamado = result.find(
      (r: any) =>
        r.fecha_llamado !== null && 
        r.fecha_atencion === null &&
        r.fecha_finalizado === null
    );

    // 7. Construir resumen
    const turns: ResumenTurnosJornada = {
      atendidos_hoy: atendidos.length,
      promedio_tiempo: promedio,
      en_espera: enEspera.length,
      cola: turnos,
      atendiendo: enAtencion,
      llamando: enLlamado,
    };

    console.log('Resumen de turnos:', turns);

    
    console.log("turns", turns);

    return turns ?? null;
  }

  async getNextId(): Promise<number> {
    await this.db.init();
    const next = await this.db.query(
      `SELECT MAX(turno_id) + 1 AS id FROM turnos`
    );

    return next[0].id ?? 1;
  }

  /**
   * Obtener todas las secuencias de turnos de una jornada y sucursal.
   */
  async allSequence(filter: SequenceFilter): Promise<any> {
    
    await this.db.init();

    if(filter.jornada_id > 0){
      const result = await this.db.query(
        `SELECT 
            t.turno_id AS id, 
            t.fecha,
            tp.prefijo,
            t.secuencia,
            tp.prefijo || printf('%03d', t.secuencia) AS turno,  
            CASE 
                WHEN t.fecha_atencion IS NOT NULL 
                    AND t.fecha_finalizado IS NULL 
                THEN true
                ELSE false
            END AS enAtencion,
            CASE 
                WHEN t.puesto_id IS NOT NULL  
                THEN (SELECT nombre FROM puestos WHERE puesto_id = t.puesto_id LIMIT 1)
                ELSE ''
            END AS enPuesto
          FROM turnos t
            JOIN jornadas j ON j.jornada_id = t.jornada_id AND j.activo = 1 
            JOIN sucursales s ON s.sucursal_id = j.sucursal_id AND s.activo = 1
            JOIN tipos tp ON tp.tipo_id = t.tipo_id AND tp.activo = 1
          WHERE 
            j.jornada_id = ?
          ORDER BY t.fecha 
        `,
        [
          filter.jornada_id,
        ]
      );
      // console.log("allSequence.result", result);
      return result;
    }

    return [];

  }

  /**
   * Obtener la siguiente secuencia de turnos.
   */
  async nextSequence(filter: SequenceFilter): Promise<number> {
    
    await this.db.init();

    const next = await this.db.query(
      `SELECT 
          MAX(t.secuencia) + 1 AS sequence,
          IFNULL(tp.secuencia_inicial, 1) AS init_sequence
        FROM turnos t
          JOIN jornadas j ON j.jornada_id = t.jornada_id AND j.activo = 1 
          JOIN sucursales s ON s.sucursal_id = j.sucursal_id AND s.activo = 1
          JOIN tipos tp ON tp.tipo_id = t.tipo_id AND tp.activo = 1
        WHERE 
          j.jornada_id = ?
          AND s.sucursal_id = ?
          AND tp.tipo_id = ?
      `,
      [
        filter.jornada_id,
        filter.sucursal_id,
        filter.tipo_id,
      ]
    );

    console.log("nextSequence.next", next);
    return next[0].sequence ?? next[0].init_sequence ?? 1;

  }

  /**
   * Crear un nuevo turno.
   */
  async create(data: TurnoCreate): Promise<number> {
    await this.db.init();

    console.log( "turno.create.data", data );

    if(data.cliente_id === 0){
        // Crear el cliente
        const clientId = await ModelClient.create({
            nombres: data.nombres,
            apellidos: data.apellidos,
            documento: data.documento,
        });
        console.log( "turno.create.clientId", clientId );
        data.cliente_id = clientId;
    }

    // Validar y crear la sguiente secuencia
    const nextSecuence = await this.nextSequence({
      jornada_id: data.jornada_id,
      sucursal_id: data.sucursal_id,
      tipo_id: data.tipo_id,
    });
    console.log( "turno.create.nextSecuence", nextSecuence );

    if( data.cliente_id > 0 && nextSecuence > 0 ){
        const result = await this.db.run(
            `INSERT INTO turnos (
                secuencia,
                fecha,
                estado,
                fecha_inicio,
                tipo_id,
                jornada_id,
                cliente_id
            ) VALUES (?, datetime('now', 'localtime'), 'creado', datetime('now', 'localtime'), ?, ?, ?)`,
            [
                nextSecuence,
                data.tipo_id,
                data.jornada_id,
                data.cliente_id
            ]
        );
        // console.log("turno.create.result", result);
        return result.lastId;
    }

    return 0;
    
  }

  /**
   * Actualizar un turno.
   */
  async update(
    id: number,
    data: TurnoUpdate
  ): Promise<boolean> {

    await this.db.init();

    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.estado !== undefined) {
    
        if( data.estado === 'cancelarLlamado' ) data.estado = "'creado'";

        fields.push('estado = ?');
        values.push(data.estado);

        switch(data.estado){
            case 'llamado':
                fields.push("fecha_llamado = datetime('now')");
            break;
            case 'atendiendo':
                fields.push("fecha_atencion = datetime('now')");
            break;
            case 'finalizado':
                fields.push("fecha_finalizado = datetime('now')");
            break;
            case 'cancelarLlamado':
                fields.push("fecha_llamado = null");
                fields.push("fecha_atencion = null");
            break;
        }
    }

    if (data.puesto_id !== undefined) {
      fields.push('puesto_id = ?');
      values.push(data.puesto_id);
    }

    if (data.activo !== undefined) {
      fields.push('activo = ?');
      values.push(data.activo);
    }

    if (fields.length === 0) return false;

    values.push(id);

    const sqlUpdate = `UPDATE turnos
       SET ${fields.join(', ')}
       WHERE turno_id = ?`;
    console.log("sqlUpdate", sqlUpdate);
    console.log("valuesUpdate", values);
    const result = await this.db.run(
      sqlUpdate,
      values
    );

    return result.changes > 0;
  }

  /**
   * Cancelar un turno.
   */
  async cancel(id: number): Promise<boolean> {
    
    if(id > 0){

      await this.db.init();

      const result = await this.db.run(
        `UPDATE turnos SET fecha_cancelado = datetime('now'), activo = 0 
          WHERE (fecha_llamado IS NULL OR fecha_atencion IS NULL) AND turno_id = ?`,
        [id]
      );

      console.log("cancel("+id+").result", result);
      return result.changes > 0;

    }
    
    return false;

  }

  /**
   * Eliminar un turno.
   */
  async delete(id: number): Promise<boolean> {
    await this.db.init();

    const result = await this.db.run(
      `DELETE FROM turnos WHERE turno_id = ?`,
      [id]
    );

    return result.changes > 0;
  }

  /**
   * Activar un turno.
   */
  async activate(id: number): Promise<boolean> {
    return await this.update(id, { activo: 1 });
  }

  /**
   * Desactivar un turno.
   */
  async deactivate(id: number): Promise<boolean> {
    return await this.update(id, { activo: 0 });
  }
}

/**
 * Instancia compartida del servicio.
 */
export const Model = new TurnoService();
