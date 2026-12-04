import { sqliteService } from '../sqlite.service';

/**
 * Modelo de datos de una Pantalla.
 */
export interface Screen {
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

/**
 * Datos necesarios para crear una Pantalla.
 */
export interface ScreenCreate {
  nombre?: string;
  // fecha: string;
  code: string;
  jornada_id: number;
  // token: string;
  ultima_conexion?: string;
  activo?: number;
}

/**
 * Datos permitidos para actualizar una Pantalla.
 */
export interface ScreenUpdate {
  // fecha?: string;
  code?: string;
  jornada_id?: number;
  token?: string;
  ultima_conexion?: string;
  activo?: number;
}

export interface Turns {
  id: number;
  fecha: string;
  turno: string;
  enAtencion: boolean;
  enPuesto: string;
}

/**
 * Servicio CRUD de Pantallas.
 */
export class ScreenService {

    protected db: any;

  constructor() {
    this.db = sqliteService;
  }
    /**
   * Obtener todas las Pantallas.
   */
  async getAll(): Promise<Screen[]> {

    await this.db.init();

    return await this.db.query(
      `SELECT 
        p.pantalla_id AS id, 
        p.fecha,
        p.nombre,
        p.code,
        p.jornada_id,
        p.token,
        p.ultima_conexion,
        p.activo 
      FROM pantallas p 
      ` // ORDER BY pantalla_id DESC
    );
  }

  /**
   * Obtener una pantalla por ID.
   */
  async getById(id: number): Promise<Screen | null> {
    await this.db.init();

    const result = await this.db.query(
      `SELECT 
        p.pantalla_id AS id, 
        p.fecha,
        p.nombre,
        p.code,
        p.jornada_id,
        p.token,
        p.ultima_conexion,
        p.activo 
      FROM pantallas p WHERE p.pantalla_id = ?`,
      [id]
    );

    return result[0] ?? null;
  }

  /**
   * Validar el codigo de acceso para permitir acceso a pantalla de sala 
   */
  async getValidateCode(code: string): Promise<boolean> {

    if(code.length > 0){

      await this.db.init();

      const result = await this.db.query(
        `SELECT 
            p.pantalla_id AS id, 
            p.fecha,
            p.nombre,
            p.code,
            p.jornada_id,
            p.token,
            p.ultima_conexion,
            p.activo 
          FROM pantallas p 
            JOIN jornadas j ON j.jornada_id = p.jornada_id AND j.activo = 1 
          WHERE p.activo = 1 AND p.code = ?`,
        [code]
      );

      return result[0] ? true : false;
      
    }

    return false;
  }

  /**
   * Validar los turnos por ID de jornada.
   */
  async getTurnsByJornada(id: number): Promise<Turns[] | null> {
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

    return result ?? null;
  }

  /**
   * Validar los turnos y jornada por ID de pantalla.
   */
  async getJornadaByScreen(code: string): Promise<Screen | null> {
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
        p.pantalla_id AS id,
        p.nombre,
        p.fecha,
        p.token, 
        p.ultima_conexion,
        j.jornada_id,
        j.nombre AS nombre_jornada 
      FROM 
        pantallas p 
        JOIN jornadas j ON j.jornada_id = p.jornada_id AND j.activo = 1 
      CROSS JOIN momento m

        WHERE
          p.code = ?
          AND p.activo = 1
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
      [hour, numberDay, code]
    );

    return result[0] ?? null;
  }

  async getNextId(): Promise<number> {
    await this.db.init();
    const next = await this.db.query(
      `SELECT MAX(turno_id) + 1 AS id FROM turnos`
    );

    return next[0].id ?? 1;
  }

  /**
   * Crear una nueva pantalla.
   */
  async create(data: ScreenCreate): Promise<number> {
    await this.db.init();

    console.log( "screen.create.data", data );

    if( data.jornada_id > 0 ){
        const result = await this.db.run(
            `INSERT INTO pantallas (
                nombre,
                fecha,
                code,
                jornada_id,
                token, 
                ultima_conexion
            ) VALUES (?, datetime('now', 'localtime'), ?, ?)`,
            [
                data.nombre,
                data.code,
                data.jornada_id
            ]
        );
        console.log("screen.create.result", result);
        return result.lastId;
    }

    return 0;
    
  }

  /**
   * Actualizar un turno.
   */
  async update(
    id: number,
    data: ScreenUpdate
  ): Promise<boolean> {

    await this.db.init();

    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.code !== undefined) {
      fields.push('code = ?');
      values.push(data.code);
    }

    if (data.jornada_id !== undefined) {
      fields.push('jornada_id = ?');
      values.push(data.jornada_id);
    }

    if (data.token !== undefined) {
      fields.push('token = ?');
      values.push(data.token);
    }

    if (data.ultima_conexion !== undefined) {
      fields.push('ultima_conexion = ?');
      values.push(data.ultima_conexion);
    }

    if (data.activo !== undefined) {
      fields.push('activo = ?');
      values.push(data.activo);
    }

    if (fields.length === 0) {
      return false;
    }

    values.push(id);

    const result = await this.db.run(
      `UPDATE pantallas
       SET ${fields.join(', ')}
       WHERE pantalla_id = ?`,
      values
    );

    return result.changes > 0;
  }

  /**
   * Eliminar una Pantalla.
   */
  async delete(id: number): Promise<boolean> {
    await this.db.init();

    const result = await this.db.run(
      `DELETE FROM pantallas WHERE pantalla_id = ?`,
      [id]
    );

    return result.changes > 0;
  }

  /**
   * Activar una Pantalla.
   */
  async activate(id: number): Promise<boolean> {
    return await this.update(id, { activo: 1 });
  }

  /**
   * Desactivar una Pantalla.
   */
  async deactivate(id: number): Promise<boolean> {
    return await this.update(id, { activo: 0 });
  }
}

/**
 * Instancia compartida del servicio.
 */
export const Model = new ScreenService();
