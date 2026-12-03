
import { sqliteService } from '../sqlite.service';
/**
 * Modelo de datos de un cliente.
 */
export interface Client {
  id: number;
  nombres: string;
  apellidos: string;
  documento: string;
}

/**
 * Datos necesarios para crear un Cliente.
 */
export interface ClientCreate {
  nombres: string;
  apellidos: string;
  documento: string;
}

/**
 * Datos permitidos para actualizar un Cliente.
 */
export interface ClientUpdate {
  id: number;
  nombres?: string;
  apellidos?: string;
  documento?: string;
}

/**
 * Servicio CRUD de Clientes.
 */
export class ClientService {

    protected db: any;

  constructor() {
    this.db = sqliteService;
  }
    /**
   * Obtener todos los clientes.
   */
  async getAll(): Promise<Client[]> {

    await this.db.init();

    return await this.db.query(
      `SELECT 
        c.cliente_id AS id, 
        c.nombres,
        c.apellidos,
        c.documento
      FROM clientes c 
      ` // ORDER BY cliente_id DESC
    );
  }

  /**
   * Obtener un puesto por ID.
   */
  async getById(id: number): Promise<Client | null> {
    await this.db.init();

    const result = await this.db.query(
      `SELECT 
        c.cliente_id AS id, 
        c.nombres,
        c.apellidos,
        c.documento 
      FROM clientes c WHERE c.cliente_id = ?`,
      [id]
    );

    return result[0] ?? null;
  }

  /**
   * Obtener un puesto por numero de documento.
   */
  async getByDocument(document: string): Promise<Client | null> {
    await this.db.init();

    const result = await this.db.query(
      `SELECT 
        c.cliente_id AS id, 
        c.nombres,
        c.apellidos,
        c.documento 
      FROM clientes c WHERE c.documento = ?`,
      [document]
    );

    // console.log("getByDocument.result", result);

    return result[0] ?? null;
  }

  /**
   * Crear un nuevo cliente.
   */
  async create(data: ClientCreate): Promise<number> {
    await this.db.init();

    const result = await this.db.run(
      `INSERT INTO clientes (
        nombres,
        apellidos,
        documento 
      ) VALUES (?, ?, ?)`,
      [
        data.nombres,
        data.apellidos,
        data.documento
      ]
    );

    return result.lastId;
  }

  /**
   * Actualizar un cliente.
   */
  async update(
    id: number,
    data: ClientUpdate
  ): Promise<boolean> {

    await this.db.init();

    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.nombres !== undefined) {
      fields.push('nombres = ?');
      values.push(data.nombres);
    }

    if (data.apellidos !== undefined) {
      fields.push('apellidos = ?');
      values.push(data.apellidos);
    }

    if (data.documento !== undefined) {
      fields.push('documento = ?');
      values.push(data.documento);
    }

    if (fields.length === 0) return false;

    values.push(id);

    const result = await this.db.run(
      `UPDATE clientes
       SET ${fields.join(', ')}
       WHERE cliente_id = ?`,
      values
    );

    return result.changes > 0;
  }

  /**
   * Eliminar un puesto.
   */
  async delete(id: number): Promise<boolean> {
    await this.db.init();

    const result = await this.db.run(
      `DELETE FROM clientes WHERE cliente_id = ?`,
      [id]
    );

    return result.changes > 0;
  }

}

/**
 * Instancia compartida del servicio.
 */
export const Model = new ClientService();
