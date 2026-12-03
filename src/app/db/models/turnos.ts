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
        t.activo 
      FROM turnos t WHERE t.turno_id = ?`,
      [id]
    );

    return result[0] ?? null;
  }

  /**
   * Obtener un puesto por ID.
   */
  async getValidForClient(id: number): Promise<Turno | null> {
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
        t.activo 
      FROM turnos t WHERE t.turno_id = ?`,
      [id]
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

    if( data.cliente_id > 0 ){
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
                1,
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

    if (data.puesto_id !== undefined) {
      fields.push('puesto_id = ?');
      values.push(data.puesto_id);
    }

    if (data.estado !== undefined) {
    
        fields.push('estado = ?');
        values.push(data.estado);

        switch(data.estado){
            case 'llamado':
                fields.push("fecha_llamado = ?");
            break;
            case 'atendiendo':
                fields.push("fecha_atencion = ?");
            break;
            case 'finalizado':
                fields.push("fecha_finalizado = ?");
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

    if (fields.length === 0) {
      return false;
    }

    values.push(id);

    const result = await this.db.run(
      `UPDATE puestos
       SET ${fields.join(', ')}
       WHERE puesto_id = ?`,
      values
    );

    return result.changes > 0;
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
