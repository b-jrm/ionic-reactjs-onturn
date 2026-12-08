
import { sqliteService } from '../sqlite.service';
/**
 * Modelo de datos de una Jornada.
 */
export interface Jornada {
  id: number;
  nombre: string;
  hora_inicio: string;
  hora_fin: string;
  sucursal_id: number;
  dias: number[];
  tipos: number[];
  activo: number;
}

export interface JornadaPuesto {
  id: number; // ID Jornada
  nombre_jornada: string;
  puesto_id: number;
  nombre_puesto: string;
  hora_inicio: string;
  hora_fin: string;
  sucursal_id: number;
  nombre_sucursal: string;
}

export interface JornadaUnique {
  id: number;
  nombre: string;
  dias: number[];
  tipos: number[];
}

/**
 * Datos necesarios para crear una Jornada.
 */
export interface JornadaCreate {
  nombre: string;
  hora_inicio: string;
  hora_fin: string;
  sucursal_id: number;
  dias: number[];
  tipos: number[];
  activo: number;
}

/**
 * Datos permitidos para actualizar una Jornada.
 */
export interface JornadaUpdate {
  nombre?: string;
  hora_inicio?: string;
  hora_fin?: string;
  sucursal_id?: number;
  dias?: number[];
  tipos?: number[];
  activo?: number;
}

/**
 * Servicio CRUD de jornadas.
 */
export class JornadaService {

    protected db: any;

  constructor() {
    this.db = sqliteService;
  }
    /**
   * Obtener todas las jornadas.
   */
  async getAll(columns?: string): Promise<Jornada[]> {

    await this.db.init();

    let result: any[];

    if( columns !== undefined && columns.length > 0 ){
      const response = await this.db.query(
        `SELECT 
          ${columns}
        FROM jornadas` // ORDER BY jornada_id DESC
      );
      result = response.values ?? [];
    }else{
      const response =  await this.db.query(
        `SELECT 
          jornada_id AS id, 
          nombre,
          hora_inicio,
          hora_fin,
          sucursal_id,
          dias,
          tipos,
          activo 
        FROM jornadas` // ORDER BY jornada_id DESC
      );
      result = response.values ?? [];
    }

    result.map((r) => ({
      ...r,
      dias: r.dias ? r.dias.split("|").map(Number) : [],
      tipos: r.tipos ? r.tipos.split("|").map(Number) : []
    }));

    console.log("result", result);

    return result;

    
  }

  /**
   * Obtener jornadas activas.
   */
  async getActive(): Promise<Jornada[]> {
    await this.db.init();

    return await this.db.query( // <Jornada>
      `SELECT
        jornada_id AS id, 
        nombre,
        hora_inicio,
        hora_fin,
        sucursal_id,
        dias,
        tipos,
        activo 
      FROM jornadas WHERE activo = 1 ORDER BY nombre ASC`
    );
  }

  /**
   * Obtener una jornada por ID.
   */
  async getById(id: number): Promise<Jornada | null> {
    await this.db.init();

    const result = await this.db.query(
      `SELECT
        jornada_id AS id, 
        nombre,
        hora_inicio,
        hora_fin,
        sucursal_id,
        dias,
        tipos,
        activo 
      FROM jornadas WHERE puesto_id = ?`,
      [id]
    );

    return result[0] ?? null;
  }

  /**
   * Obtener una jornada por ID de operador (Cuando ingresa un operador, se valida que tenga una joranada actual activo dentro del horario establecido).
   */
  async getDataByOperator(id: number): Promise<JornadaPuesto> {
    
    const now = new Date();
    const numberDay = now.getDay();

    // Hora local en formato HH:mm
    const hour = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const daysTxt = [ 'Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado', 'Domingo' ];
    console.log("sucursal("+id+")-dayTxt("+numberDay+")",daysTxt[numberDay]+" - "+hour);

    await this.db.init();

    const result = await this.db.query(
      `WITH momento AS (
        SELECT
          ? AS hora_actual,
          ? AS dia_actual
      )
      SELECT
        p.puesto_id,
        p.nombre || ' ' || p.numero AS nombre_puesto,
        j.jornada_id AS id, 
        j.nombre AS nombre_jornada,
        j.hora_inicio,
        j.hora_fin,
        s.sucursal_id,
        s.nombre AS nombre_sucursal 

      FROM puestos p 
        CROSS JOIN momento m

          JOIN sucursales s ON s.sucursal_id = p.sucursal_id AND s.activo = 1

          JOIN jornadas j ON j.sucursal_id = s.sucursal_id AND j.activo = 1
            -- Validar día de inicio de la jornada
            AND j.dias LIKE '%' ||  m.dia_actual || '%'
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

        WHERE p.activo = 1 AND p.usuario_id = ?
      `,
      [hour, numberDay, id]
    );

    return result[0] ?? null;
  }

  /**
   * Obtener una jornada por ID de sucursal.
   */
  async getBySucursal(id: number): Promise<Jornada[]> {
    await this.db.init();

    const result = await this.db.query(
      `SELECT 
        jornada_id AS id, 
        nombre,
        hora_inicio,
        hora_fin,
        sucursal_id,
        dias,
        tipos,
        activo
      FROM jornadas WHERE sucursal_id = ?`,
      [id]
    );

    console.log("result.getBySucursal", result);

    result.map((r: Jornada) => {
      
      // console.log("r",r);
      
      if(typeof r.dias === 'string') r.dias = String(r.dias).split("|").map(Number);
      if(typeof r.tipos === 'string') r.tipos = String(r.tipos).split("|").map(Number);

      return {
        ...r,
        dias: r.dias,
        tipos: r.tipos
      }
    });

    // console.log("result1", result);

    return result;
  }

  /**
   * Obtener una jornada unica activa por ID de sucursal, que este dentro dentro del dia y hora de consulta.
   */
  async getActiveUniqueBySucursal(id: number): Promise<JornadaUnique | null> {
    await this.db.init();

    const now = new Date();
    const numberDay = now.getDay();

    // Hora local en formato HH:mm
    const hour = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const daysTxt = [ 'Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado', 'Domingo' ];
    console.log("sucursal("+id+")-dayTxt("+numberDay+")",daysTxt[numberDay]+" - "+hour);

    // const result = await this.db.query(
    //   `WITH momento AS (
    //     SELECT
    //       ? AS hora_actual,
    //       ? AS dia_actual
    //   )
    //   SELECT 
    //     j.jornada_id AS id, 
    //     j.nombre,
    //     j.hora_inicio,
    //     j.hora_fin,
    //     j.sucursal_id,
    //     CAST(j.dias AS BLOB) AS dias,
    //     typeof(j.dias) AS tipo_dias,
    //     j.tipos,
    //     j.activo,
    //     m.hora_actual,
    //     m.dia_actual,
    //     CASE
    //       WHEN hex(j.dias) LIKE '%' || printf('%02X', m.dia_actual) || '%'
    //         THEN 'Si aplica'
    //         ELSE 'No aplica'
    //     END AS aplica_hoy
    //     CASE
    //       WHEN hex(j.dias) LIKE '%' || printf('%02X', m.dia_actual) || '%'
    //         THEN 'Si aplica'
    //         ELSE 'No aplica'
    //     END AS aplica_hoy
    //   FROM jornadas j 
    //     CROSS JOIN momento m
    //     WHERE j.sucursal_id = ?`,
    //   [hour, numberDay, id]
    // );

    const result = await this.db.query(
      `WITH momento AS (
        SELECT
          ? AS hora_actual,
          ? AS dia_actual
      )
      SELECT
          j.jornada_id AS id,
          j.nombre,
          j.tipos,
          j.dias
      FROM jornadas j
      CROSS JOIN momento m
      WHERE j.sucursal_id = ?
        AND j.activo = 1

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
      LIMIT 1`,
      [hour, numberDay, id]
    );

    console.log("result.jornada_disponible", result);

    result.map((r: JornadaUnique) => {
      
      // console.log("r",r);
      
      if(typeof r.tipos === 'string') r.tipos = String(r.tipos).split("|").map(Number);
      if(typeof r.dias === 'string') r.dias = String(r.dias).split("|").map(Number);

      return {
        ...r,
        tipos: r.tipos
      }
    });

    // console.log("result1", result);

    return result.length > 0 ? result[0] : null;
  }

  async getNextId(): Promise<number> {
    await this.db.init();
    const next = await this.db.query(
      `SELECT MAX(jornada_id) + 1 AS id FROM jornadas`
    );

    return next[0].id ?? 1;
  }

  async formatDate24 (time: string): Promise<string> {

    const [clock, period] = time.trim().split(' ');
    const [hourValue, minutes] = clock.split(':').map(Number);
    let hours = hourValue;

    if (period.toUpperCase() === 'PM' && hours !== 12) {
      hours += 12;
    }

    if (period.toUpperCase() === 'AM' && hours === 12) {
      hours = 0;
    }

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
  };

  /**
   * Crear una nueva jornada.
   */
  async create(data: JornadaCreate): Promise<number> {
    await this.db.init();
    console.log("create.data", data);
    const result = await this.db.run(
      `INSERT INTO jornadas (
        nombre,
        hora_inicio,
        hora_fin,
        sucursal_id,
        dias,
        tipos
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.nombre,
        this.formatDate24(data.hora_inicio),
        this.formatDate24(data.hora_fin),
        data.sucursal_id,
        data.dias.join('|'),
        data.tipos.join('|')
      ]
    );
    console.log("create.result", result);
    return result.lastId;
  }

  /**
   * Actualizar una jornada.
   */
  async update(
    id: number,
    data: JornadaUpdate
  ): Promise<boolean> {

    await this.db.init();

    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.nombre !== undefined) {
      fields.push('nombre = ?');
      values.push(data.nombre);
    }

    if (data.hora_inicio !== undefined) {
      fields.push('hora_inicio = ?');
      values.push(data.hora_inicio);
    }

    if (data.hora_fin !== undefined) {
      fields.push('hora_fin = ?');
      values.push(data.hora_fin);
    }

    if (data.sucursal_id !== undefined) {
      fields.push('sucursal_id = ?');
      values.push(data.sucursal_id);
    }

    if (data.dias !== undefined) {
      fields.push('dias = ?');
      values.push(data.dias.join('|'));
    }

    if (data.tipos !== undefined) {
      fields.push('tipos = ?');
      values.push(data.tipos.join('|'));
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
      `UPDATE jornadas
       SET ${fields.join(', ')}
       WHERE jornada_id = ?`,
      values
    );

    return result.changes > 0;
  }

  /**
   * Eliminar una jornada.
   */
  async delete(id: number): Promise<boolean> {
    await this.db.init();

    const result = await this.db.run(
      `DELETE FROM jornadas WHERE jornada_id = ?`,
      [id]
    );

    return result.changes > 0;
  }

  /**
   * Activar una jornada.
   */
  async activate(id: number): Promise<boolean> {
    return await this.update(id, { activo: 1 });
  }

  /**
   * Desactivar una jornada.
   */
  async deactivate(id: number): Promise<boolean> {
    return await this.update(id, { activo: 0 });
  }
}

/**
 * Instancia compartida del servicio.
 */
export const Model = new JornadaService();
