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
- Béisbol registra el número de entrada como dato estructurado, permite indicar carreras impulsadas por jonrón y mantiene una línea por entrada que se rehace al corregir una acción, incluso si el detalle individual es privado.
- Baloncesto ya bloquea el cierre con empate; el organizador debe reanudar y registrar la prórroga antes del resultado final.
- La revisión independiente llevó a endurecer escritura de plantillas aprobadas, congelar los equipos/categoría al iniciar un partido y revalidar el empate de baloncesto también cuando se corrige el marcador final. El béisbol persiste entrada y equipo al bate para retomar correctamente tras recarga.
- Marcadores y estadísticas derivadas quedaron reservados a RPC transaccionales; se retiró la escritura directa de resultados para evitar scorelines sin eventos.
- Calendario y cambios de estado también pasan ahora por RPC validados; la sesión autenticada ya no puede escribir filas de partido directamente.
- Una excepción de plantilla ahora abre una versión nueva con motivo y aprobación del organizador. Cada partido fija la versión exacta de ambos equipos al empezar, así que las correcciones históricas no admiten jugadores nuevos y los cambios no alteran la elegibilidad del partido en vivo.
- El panel de torneo muestra el motivo, estado, historial y diferencias de cada enmienda antes de aprobarla; la base de datos no permite omitir la aprobación auditada por una actualización directa.
- Un borrador de enmienda se puede descartar de forma explícita; queda registrado en el historial y no afecta la plantilla aprobada.
- Se conserva el acceso público a los nombres y fotos de plantillas históricas cuando el torneo permite publicarlos, con los mismos controles de privacidad.
- Se eliminaron los resultados y el calendario estáticos de demo: los dos portales ahora consultan partidos publicados reales, con rutas ES/EN, enlace a torneo/partido y actualización Realtime más respaldo periódico.
- El feed también escucha inserciones de eventos, muestra conexión y última actualización, y la navegación móvil ofrece las cuatro áreas públicas. Las horas indican la zona aproximada inferida de país/conexión.
- RLS limita plantillas y fotos públicas a la versión vigente o a versiones fijadas en partidos; una plantilla retirada antes de jugar no queda consultable por API. El acceso histórico sigue sujeto a privacidad del torneo.

## Siguiente trabajo

### Bloque completado: portafolio de torneos del club
- La ficha del equipo ahora muestra las participaciones vinculadas, su categoria, estado, plantilla y cantidad de jugadores; las ediciones privadas se identifican sin enlazarlas a una ruta publica.
- `copa_list_team_tournaments` expone ese resumen solo al propietario autenticado del equipo y evita dar acceso general a torneos privados o rosters.
- Migracion nueva: `202611270009_team_tournament_portfolio.sql`. Aplicarla despues de la 008.
- Revision estatica solamente; no se ejecutaron pruebas, build ni lint.

### Bloque completado: clasificacion sensible al deporte
- Futbol calcula 3 puntos por victoria y 1 por empate; baloncesto y beisbol priorizan victorias.
- El orden de desempate configurado se aplica a head-to-head entre equipos empatados en puntos, diferencia, anotacion y juego limpio por tarjetas; las metricas quedan en `tiebreak_values`.
- Se expone la columna de puntos en tablas publicas de futbol y se corrige el texto para describir el alcance real del ajuste.
- Migracion nueva: `202611270010_sport_aware_standings.sql`. Aplicarla despues de la 009.
- Revision estatica solamente; no se ejecutaron pruebas, build ni lint.

1. Completar reglas deportivas mas profundas: tandas de penales, prorroga por modalidad, media entrada/finales de beisbol y validacion de estadisticas derivadas. Ya se aplican puntos de liga y criterios de desempate configurables en las tablas.
2. Completar invitaciones y reclamacion de equipos provisionales y ampliar el control de lista de espera.
3. Completar gestion de fechas, sedes, disponibilidad, conflictos y reprogramacion masiva.
4. Completar paneles de jugador/equipo, notificaciones, reportes/exportacion, mejores filtros públicos y revisión de privacidad, accesibilidad, errores y responsive en cada ruta ES/EN.
## Verificación
Hasta que se solicite, no ejecutar pruebas, build ni lint. Las revisiones de este avance son estáticas.
