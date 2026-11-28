# COPA PRO — registro de avance
Estado: reconstrucción activa. La demo anterior es referencia histórica, no una base visual o funcional que se deba preservar.
## Producto acordado
- Experiencia internacional en español e inglés; deportes iniciales: fútbol (11, 7, sala), baloncesto (5x5, 3x3) y béisbol.
- Explorar y seguir torneos públicos sin cuenta. Los seguimientos anónimos viven en el navegador.
- Acceso con correo y contraseña o Google; registro con nombre, apellido y país. Sin teléfono por ahora.
- Zona horaria inferida del país del perfil y headers confiables de IP; no guardar la IP ni preguntar la zona.
- Sin pagos. Torneos públicos por defecto, con opción privada.
- El organizador administra inscripciones, plantillas por torneo, calendario y marcador en vivo. Las plantillas aprobadas quedan congeladas como instantánea de esa edición.
- El dueño administra la identidad del club y su plantilla base. Datos de menores mínimos; nombres, estadísticas y fotos con controles de privacidad.
- Tareas cotidianas directas; ajustes infrecuentes y avanzados agrupados. Kit de interfaz consistente, accesible y responsive.
## Ya implementado
- Dominio nuevo `copa_*`, migración Supabase independiente de las tablas del demo, RLS y bucket privado para media.
- Rutas localizadas, correo/contraseña, OAuth Google, perfil básico y recuperación de acceso.
- Descubrimiento público, seguimiento anónimo local, detalle de torneo, resultados, tablas y líderes estadísticos.
- Administración de clubes, colores, escudo, plantilla base e imágenes; creación de torneo, solicitudes, importación y bloqueo de plantilla por edición.
- Operación de partidos y eventos de fútbol, baloncesto y béisbol; publicación de marcador por Realtime.
- Operacion y correccion/retiro transaccional de eventos de futbol, baloncesto y beisbol. El motivo queda auditable, el marcador y estadisticas se ajustan, y el reemplazo se enlaza al original. Se permiten correcciones en partidos en vivo, pausados o finalizados; al corregir resultados finalizados se reconstruyen las posiciones y se valida/actualiza el avance del cuadro.
- Generación de formatos liga, grupos y eliminación directa; manejo de byes y avance de ganadores. Fechas y sedes configurables por ronda y editables por partido.
- Siembra de playoffs para dos grupos y dos clasificados; tablas públicas separadas por grupo.
- Páginas públicas individuales de partido con marcador y cronología de acciones. La cronología individual solo se consulta si la plantilla del torneo es pública.
- Dirección visual propia, kit de estilos y soporte responsive; skills locales instaladas: `frontend-design`, `motion-design` y `threejs-procedural-geometry`.
- Los cupos globales y por categoria se verifican bajo bloqueo de base de datos; las aceptaciones simultaneas no pueden excederlos. Las solicitudes validan categoria, identidad del solicitante y deporte del equipo. La base de datos exige plantillas no vacias y aprobadas antes de iniciar o reanudar un partido.

## Siguiente trabajo

1. Completar y revisar reglas deportivas de desempate, prorroga, penales, beisbol por entrada y estadisticas derivadas.
2. Completar invitaciones y reclamacion de equipos provisionales, lista de espera y cambios auditados de plantilla.
3. Completar gestion de fechas, sedes, disponibilidad, conflictos y reprogramacion masiva.
4. Completar paneles de jugador/equipo, notificaciones, reportes/exportacion y revision de privacidad, accesibilidad, errores y responsive en cada ruta ES/EN.
## Verificación
Hasta que se solicite, no ejecutar pruebas, build ni lint. Las revisiones de este avance son estáticas.
