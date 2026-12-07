
export const ROLE_PERMISSIONS: Record<string, string[]> = {

    Administrador: [
        'dashboard.ver',
        'sucursales.ver',
        'sucursales.crear',
        'sucursales.editar',
        'jornadas.ver',
        'jornadas.crear',
        'jornadas.editar',
        'puestos.ver',
        'puestos.crear',
        'puestos.editar',
        'usuarios.ver',
        'usuarios.editar',
        'monitoreo.ver',
        'reportes.ver'
    ],

    Operador: [
        // 'dashboard.ver',
        // 'puestos.ver',
        'turnos.ver',
        'turnos.llamar',
        'turnos.atender',
        // 'monitoreo.ver'
    ],

    Cliente: [
        // 'dashboard.ver',
        'turnos.solicitar',
        'turnos.ver'
    ]

};
