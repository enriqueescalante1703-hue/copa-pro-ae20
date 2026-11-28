# COPA PRO â€” plan de rediseÃ±o de producto

> Especificación de producto viva para la reconstrucción. La demo no se conserva como experiencia final. El desarrollo avanza en cortes verticales; esta especificación guía los flujos y registra lo pendiente antes de considerar completa la v1.

## 1. Objetivo y principios

Reconstruir COPA PRO como una plataforma multideporte inspirada en Copa Fácil y ampliada con perfiles reutilizables de equipos, plantillas por competición y seguimiento público sin cuenta. La app anterior era un demo: sus pantallas, esquema y flujos no se preservan. Solo se reutiliza infraestructura técnica que siga siendo útil; producto, rutas, datos y diseño se rehacen.

- Consultar torneos, partidos, tablas y perfiles pÃºblicos no requiere cuenta.
- La IP solo se usa transitoriamente para inferir la zona horaria junto con el país del perfil. No se almacena ni se usa para identificar a una persona.
- El seguimiento anonimo vive en el almacenamiento local del navegador. No se requiere cuenta para explorar ni seguir torneos.
- Las tareas frecuentes deben estar visibles y ser directas. ConfiguraciÃ³n rara, controles de alto impacto y reglas avanzadas van en secciones secundarias con contexto y confirmaciÃ³n.
- Cada dato debe tener dueÃ±o, alcance y fuente. Los datos de una ediciÃ³n no deben mutar por cambios posteriores al perfil del equipo.
- En vivo y estadÃ­sticas requieren historial auditable, correcciones recuperables y estado fresco visible.
- El sistema visual debe ser propio, consistente, accesible, rÃ¡pido y usable con una mano en mÃ³vil; el 3D y el movimiento son recursos opcionales sujetos a rendimiento y propÃ³sito.

## 2. Referencia de producto

Copa FÃ¡cil comunica un flujo corto para configurar torneos y equipos, automatizar calendario, publicar resultados y actualizar tablas/rankings. Su web presenta calendarios, formatos liga/grupos/eliminaciÃ³n, estadÃ­sticas de jugadores, actas, noticias, medios y perfiles pÃºblicos; la App Store tambiÃ©n describe categorÃ­as, inscripciones, moderadores, encuestas y exportaciÃ³n/impresiÃ³n. En nuestro producto, tomamos esas capacidades como referencia, no como copia visual o de marca.

- [Web de Copa FÃ¡cil en espaÃ±ol](https://copafacil.com.br/es/)
- [Ficha de Copa FÃ¡cil en App Store](https://apps.apple.com/es/app/copa-f%C3%A1cil-crear-torneos/id1444543396?platform=ipad)
- [Google Play: Copa FÃ¡cil](https://play.google.com/store/apps/details?id=com.copafacil)

## 3. Roles y permisos

| Rol | Puede hacer | No implica |
|---|---|---|
| Visitante | Descubrir, consultar y seguir localmente torneos pÃºblicos | Identidad estable por IP; permisos de ediciÃ³n |
| Cuenta personal | Gestionar perfil, equipos propios y preferencias | Ser organizador de todos los torneos |
| Administrador de equipo | Gestionar perfil permanente del club y preparar inscripciones/plantillas | Cambiar una plantilla aprobada sin proceso |
| Organizador | Configurar una competiciÃ³n, aceptar equipos/plantillas, calendario y resultados | Poseer el perfil de equipo que invita |
| Operador de partido | En el lanzamiento, el creador/organizador del torneo registra eventos en vivo | DelegaciÃ³n general a terceros en el lanzamiento |
| Moderador | Permisos explÃ­citos delegados por torneo | Acceso global por un rol general |

Los permisos se asignan por membresÃ­a/recurso (equipo, torneo y partido). Debe ser posible revocar invitaciones y dejar auditorÃ­a del autor y fecha.

## 4. Flujos principales

### 4.1 Seguidor sin cuenta

1. Inicio: En vivo ahora, Hoy, PrÃ³ximos y actividad reciente; â€œdestacadosâ€ explica seÃ±ales visibles (en vivo, horario prÃ³ximo, actividad, seguidores) y ofrece ordenar/filtros.
2. Buscar por torneo, equipo, jugador, ciudad o categorÃ­a; filtros por fecha, estado, modalidad y regiÃ³n. UbicaciÃ³n precisa solo con permiso expreso.
3. Abrir torneo pÃºblico directo por URL: resumen, partidos, tabla/fases, equipos, estadÃ­sticas, noticias y reglas.
4. Seguir o dejar de seguir; lista â€œMis torneosâ€ persiste en localStorage/IndexedDB y puede exportarse/compartirse. VacÃ­os claros si se borrÃ³ el almacenamiento.
5. Abrir partido: marcador, tiempo/periodo, estado de conexiÃ³n, Ãºltima actualizaciÃ³n, cronologÃ­a de eventos y enlaces a equipos/jugadores.
6. En conversiÃ³n a cuenta, fusionar favoritos locales con los ya existentes, mostrando conflictos antes de reemplazar.

### 4.2 Crear y operar torneo

1. Crear borrador con nombre, deporte/modalidad, categoría, país/ubicación, fechas, visibilidad y organizador. La zona horaria se infiere automáticamente del país del perfil y la IP; nunca se pregunta.
2. Elegir plantilla guiada: liga, grupos + eliminaciÃ³n, eliminaciÃ³n directa; configurar nÃºmero de participantes, ida/vuelta, clasificaciÃ³n, desempates y reglas. Validar combinaciones imposibles con explicaciÃ³n.
3. AÃ±adir equipos: invitar perfil existente, revisar solicitud, registrar equipo provisional o importaciÃ³n. Los equipos provisionales tienen enlace/token de reclamaciÃ³n revocable y verificaciÃ³n del reclamante.
4. Recibir plantillas y aprobar, devolver con comentario o rechazar con motivo. Establecer fechas y requisitos de inscripciÃ³n.
5. Generar borrador de calendario; revisar jornadas, descansos, sedes y horarios antes de publicar. Cambios posteriores muestran historial y notificaciÃ³n.
6. Publicar; portal pÃºblico actualizado. Panel â€œHoyâ€ muestra pendientes, solicitudes, partidos y acciones recientes.
7. El creador/organizador opera el registro en vivo. OperaciÃ³n de partido: prepartido â†’ en vivo â†’ medio tiempo/suspendido â†’ finalizado â†’ corregido/reabierto con permisos. La asignaciÃ³n de Ã¡rbitros es un dato operativo, no concede por sÃ­ sola permiso para editar el marcador.
8. Registrar gol, autogol, tarjeta, sustituciÃ³n, penal, inicio/fin de periodo y observaciÃ³n. Acciones rÃ¡pidas; deshacer con una ventana breve y correcciones posteriores con motivo y auditorÃ­a.
9. ClasificaciÃ³n y estadÃ­sticas se derivan de partidos/eventos confirmados; marcar datos incompletos y resultados provisionales.

### 4.3 DueÃ±o de equipo

1. Crear perfil estable: nombre, escudo, descripciÃ³n, colores, contactos pÃºblicos y administradores.
2. Para cada torneo crear una `inscripciÃ³n de equipo` separada y una plantilla de jugadores propia. Perfil estable puede sugerir datos como borrador, nunca hacer elegible automÃ¡ticamente.
3. Editar plantilla mientras estÃ¡ en borrador; enviar al organizador; revisar estado y comentarios.
4. Tras aprobaciÃ³n/cierre, bloqueada. El dueÃ±o del equipo puede solicitar alta/baja/correcciÃ³n con razÃ³n; solo el creador/organizador del torneo puede aprobar y aplicar el cambio, dejando autorizador, fecha efectiva e historial. No borrar eventos histÃ³ricos.
5. Consultar plantilla y estadÃ­sticas en contexto torneo/temporada. Cambiar el escudo del club no reescribe la ficha visual archivada de la ediciÃ³n.

### 4.4 Reclamar equipo creado por organizador

Organizador crea perfil provisional y participaciÃ³n/plantilla de la competiciÃ³n; entrega enlace de reclamaciÃ³n. El usuario verifica control mediante invitaciÃ³n autenticada o revisiÃ³n del organizador. Reclamar vincula el perfil, no sustituye la plantilla aceptada ni entrega permiso para modificar el torneo. Duplicados pasan por fusiÃ³n auditada preservando IDs y relaciones.

## 5. Reglas de negocio que no deben perderse

- Equipo (club) y participaciÃ³n de equipo en torneo son entidades distintas.
- La plantilla pertenece a una participaciÃ³n/ediciÃ³n, no al equipo en abstracto.
- Un jugador debe poder asociarse al equipo sin cuenta personal; una eventual cuenta de jugador no es requisito para registrarlo.
- Un dorsal no se repite dentro de la misma plantilla (salvo regla configurable); tampoco un jugador duplicado en la participaciÃ³n.
- Estados de plantilla: borrador, enviada, cambios solicitados, aprobada, bloqueada, con solicitud de cambio y cerrada.
- El bloqueo es por torneo/categorÃ­a y fecha; las excepciones son explÃ­citas y auditadas. El organizador decide solicitudes de altas/bajas/correcciones, incluso las de emergencia, y registra el motivo y efecto sobre elegibilidad/sanciones.
- Eventos son fuente de verdad del marcador y estadÃ­sticas calculadas. Evento revertido conserva historia; la proyecciÃ³n actual no cuenta eventos revertidos.
- Resultado final puede tener correcciÃ³n por permiso elevado y motivo; conservar versiÃ³n anterior.
- Hora local de sede se guarda/representa con zona horaria IANA para evitar cambios de horario ambiguos.
- Cada partido fija el snapshot aprobado de ambos equipos al iniciar. Los eventos tardíos y las correcciones solo pueden usar jugadores de esas versiones, aunque después se apruebe una plantilla nueva.
- PÃºblico/privado se aplica al torneo. PolÃ­tica propuesta de privacidad: recopilar el mÃ­nimo necesario; perfil del equipo, calendario, resultados y estadÃ­sticas son pÃºblicos solo si el torneo es pÃºblico; fotos de jugadores y nombres visibles requieren habilitaciÃ³n y autorizaciÃ³n apropiadas; fecha de nacimiento completa, documento, direcciÃ³n, telÃ©fono, correo y datos de salud nunca se exponen al pÃºblico. No pedir documentos de identidad o datos de salud salvo necesidad demostrable del torneo. Separar campos privados de los datos deportivos pÃºblicos, limitar el acceso al organizador, proteger carga/descarga de archivos, permitir correcciÃ³n y eliminaciÃ³n segÃºn obligaciones legales, y definir consentimiento de tutor y controles reforzados cuando participen menores. Los torneos privados no aparecen en bÃºsqueda ni vistas pÃºblicas; el acceso se concede por invitaciÃ³n/enlace protegido. Antes del lanzamiento se confirmarÃ¡n jurisdicciÃ³n, consentimiento, retenciÃ³n y procedimiento de eliminaciÃ³n.

## 6. Borrador del modelo de datos

IDs UUID, tiempos UTC y pertenencia explÃ­cita. Campos concretos, restricciones e Ã­ndices se definirÃ¡n en diseÃ±o de esquema.

| Entidad | PropÃ³sito / relaciones principales |
|---|---|
| `users`, `profiles` | Identidad de cuenta y preferencias; acceso opcional para consulta pÃºblica |
| `organizations`, `organization_members` | Grupos administradores con roles por organizaciÃ³n, opcional al inicio |
| `teams`, `team_members` | Perfil estable del club y sus administradores |
| `entry_players` | entry_id, nombre visible, foto opcional, created_by | Identidad de jugador limitada a esa participación/torneo; sin perfil deportivo global ni DOB/documento/teléfono/dirección |
| `tournaments`, `tournament_staff` | CompeticiÃ³n, ajustes, dueÃ±o y miembros/permisos |
| `tournament_categories`, `stages`, `groups` | CategorÃ­as, fases, grupos y orden competitivo |
| `tournament_entries` | tournament_id, category_id, team_id nullable, provisional_team_name, snapshot de club, status, registration_mode_override, claim_token_hash/expires_at/consumed_at/revoked_at | Unique parcial por team_id; provisional homónimo solo genera advertencia; token de un uso |
| `entry_players`, `roster_versions`, `roster_players` | Identidad mínima de jugador dentro de entry; versiones congeladas por edición; roster_players mantiene dorsal y snapshot por versión |
| `entry_players` / `roster_players` | No hay jugador global obligatorio; ficha y estadísticas permanecen bajo participación/torneo |
| `venues`, `matches` | Canchas y calendario: fase, equipos participantes, hora, Ã¡rbitro, estado y marcador proyectado |
| `match_events` | Diario append-only de eventos, autor, tiempo deportivo, tiempo de registro, correcciÃ³n/reversiÃ³n |
| `match_assignments` | Permisos por partido; durante el lanzamiento solo el creador/organizador autorizado puede registrar en vivo |
| `standings` / `player_stats` | Proyecciones derivadas, reconstruibles desde partidos/eventos confirmados |
| `audit_log`, `change_requests` | Acciones sensibles, solicitudes de cambio de plantilla, correcciones y decisiones |
| `follows` (cuenta) / almacenamiento local (anÃ³nimo) | Seguimiento sincronizable solo con cuenta; favoritos anÃ³nimos no dependen de IP |
| `media_assets`, `announcements` | Escudos, fotos, reglamentos y noticias con reglas de acceso |

El esquema Supabase actual no es base para extender sin mÃ¡s: mezcla `organization_id` y `tournament_id` en equipo, acopla roles a perfiles y tiene campos y tablas de estadÃ­sticas de baloncesto. La siguiente fase debe proponer migraciÃ³n/reemplazo y estrategia de respaldo antes de cualquier cambio destructivo.

## 7. Arquitectura tÃ©cnica a decidir

Base visible: Next.js 16.4.6, React 19.3, Supabase Auth/Postgres/Storage y Tailwind CSS 4. MÃ©todos de acceso definidos: correo/contraseÃ±a y Google. El telÃ©fono no se solicita en esta fase. La documentaciÃ³n local consultada para este Next incluye el lÃ­mite server/client y Route Handlers como endpoints pÃºblicos; confirmar guÃ­as especÃ­ficas y RLS de la versiÃ³n antes de implementar.

Decisiones ya recibidas: los tres deportes iniciales son fútbol, baloncesto y béisbol; acceso con correo/contraseña y Google; registro con nombre y apellido; sin teléfono por ahora; se aceptan jugadores menores y su ficha deportiva solo requiere nombre y foto; torneos públicos por defecto con opción privada; el creador/organizador del torneo opera los partidos en vivo y es quien autoriza los cambios de plantilla. En v1 no hay pagos ni delegación del control live. La política de privacidad se propone en este documento para revisión.

El lanzamiento es multideporte limitado a fÃºtbol, baloncesto y bÃ©isbol. Cada torneo elige un solo deporte; puede incluir categorÃ­as del mismo deporte, no mezclar disciplinas con reglas incompatibles en un mismo cuadro. El modelo debe tener reglas, eventos y estadÃ­sticas especÃ­ficas por deporte; no se debe forzar una tabla estadÃ­stica comÃºn. La experiencia de torneo, equipos, permisos, calendario y publicaciÃ³n sÃ­ se comparte. Cada deporte tendrÃ¡ su configuraciÃ³n validada (periodos/tiempos, reglas de empate y eventos propios).

- Web pÃºblica server-rendered para URLs indexables; componentes cliente solo donde hay interacciÃ³n o realtime.
- Supabase como backend transaccional con RLS por recurso y roles; la clave de servicio solo en entorno servidor. Ninguna policy pÃºblica genÃ©rica de escritura.
- Realtime para marcador/eventos publicados; fallback de polling/reconexiÃ³n, Ãºltima actualizaciÃ³n y Ãºltimo valor vÃ¡lido visible.
- RPC/transacciones para aprobar plantilla, publicar calendario, cerrar partido y recalcular proyecciones sin estados parciales.
- Storage separado por visibilidad, lÃ­mites/tipos de archivo y autorizaciÃ³n.
- La app sin cuenta es funcional para lectura y preferencias locales; crear torneos, equipos gestionables y cambios requiere sesiÃ³n para atribuciÃ³n/auditorÃ­a.
- IP solo para protecciÃ³n de abuso o analÃ­tica agregada, con retenciÃ³n mÃ­nima definida; no guardar identificador de seguimiento anÃ³nimo ni mostrar inferencia de ubicaciÃ³n por IP. RegiÃ³n de descubrimiento usa ciudad elegida o geolocalizaciÃ³n explÃ­cita.
- Respuestas a torneo/equipo privado y a recurso inexistente deben evitar confirmar a visitantes no autorizados si el recurso privado existe.
- La cuenta sin telÃ©fono usa correo verificado para recuperaciÃ³n. Perfil bÃ¡sico: nombre, apellido y correo; Google puede aportar nombre y correo, y la app pide nombre/apellido que falten.
- Definir respaldo, exportaciÃ³n de datos, privacidad/borrado, polÃ­tica de retenciÃ³n, lÃ­mites y observabilidad.

## 8. Arquitectura de informaciÃ³n y pantallas

**PÃºblico:** Inicio/descubrimiento, bÃºsqueda, En vivo, Mis torneos, calendario, perfil de torneo con pestaÃ±as Resumen/Partidos/Tabla/Equipos/EstadÃ­sticas/Noticias, partido en vivo, equipo, jugador, organizador.

**Ãrea de cuenta:** Inicio segÃºn rol; equipos; plantilla por torneo; invitaciones y notificaciones; perfil/preferencias.

**OrganizaciÃ³n:** Selector de torneo; Hoy; asistentes de ConfiguraciÃ³n, Equipos/inscripciones, Plantillas, Calendario, Partidos, EstadÃ­sticas, Publicaciones, Ajustes y Equipo organizador.

NavegaciÃ³n mÃ³vil prioriza Inicio, En vivo, Torneos y Seguidos; acciones administrativas pueden usar barra inferior/contextual. Evitar convertir todas las pantallas en un panel de tarjetas: tablas y calendarios usan layouts propios con alternativa mÃ³vil.

## 9. Kit visual y reglas de interfaz

Fuente Ãºnica de verdad en tokens y componentes. Cada pantalla debe componer el kit y declarar excepciones justificadas.

- Tokens: color semÃ¡ntico, tipografÃ­a y escala, espaciado, radios, sombras, bordes, tamaÃ±os tÃ¡ctiles, capas, motion y breakpoints.
- Componentes base: Button (variantes/tamaÃ±os/estados), Link, Input, Select, Textarea, Checkbox, Radio, Switch, Field/Error/Hint, Badge/Status, Avatar/TeamMark, Card/Surface, Tabs, Menu de 3 puntos, Dialog/Drawer, Toast, Empty/Loading/Error, Table, MatchRow/Scoreboard, Timeline, FilterBar, Pagination y Upload.
- Estados necesarios: reposo, hover, foco visible, activo, deshabilitado, carga, error, Ã©xito, sin datos y offline/desactualizado.
- DiseÃ±o de tareas: acciÃ³n frecuente prominente; acciones secundarias en menÃº; avanzadas agrupadas y explicadas; acciones irreversibles requieren confirmaciÃ³n y recuperaciÃ³n cuando sea posible.
- Accesibilidad: teclado, lector de pantalla, contraste, movimiento reducido, no depender solo del color, textos de error asociados y objetivos tÃ¡ctiles adecuados.
- Responsive: tokens y patrones especÃ­ficos para mÃ³vil, tablet y desktop; tablas pueden convertirse en filas detalladas o mantener encabezado/contexto en scroll.
- Motion breve y funcional (marcador/evento/feedback), pausado con `prefers-reduced-motion`; nada bloquea interacciÃ³n ni requiere 3D para entender datos.

### Skills investigadas e instaladas

Se revisaron origen, alcance y licencia antes de instalar referencias locales en `.agents/skills/`:

- `frontend-design`: guia de direccion visual y frontend distintivo para las pantallas y el kit compartido.
- `motion-design`: patrones de movimiento, microinteracciones y accesibilidad; usar cuando comuniquen estado o mejoren una tarea.
- `threejs-procedural-geometry`: referencia de geometria procedural; no agrega Three.js ni obliga a usar 3D. Apunta a WebGPU sin fallback WebGL, asi que cualquier escena debe justificar rendimiento y soporte movil.

La prioridad es un sistema propio, responsive, rapido y accesible. El 3D es opcional; tener la skill no justifica agregar dependencias ni escenas decorativas.
## 10. Fases de definiciÃ³n y entrega

1. **Descubrimiento:** acordar deporte, alcance publico, visibilidad, privacidad, estadisticas y reglas. Las pantallas actuales son demo; el inventario detecta capacidades y riesgos, no define que conservar visualmente.
2. **EspecificaciÃ³n funcional:** historias y criterios de aceptaciÃ³n por rol; rutas y estados de cada pantalla; excepciones, errores, vacÃ­os, permisos y notificaciones.
3. **Modelo de dominio:** ERD, diccionario de campos, claves/Ã­ndices/constraints, estados y transiciones; reglas de derivaciÃ³n de tabla/estadÃ­sticas.
4. **Seguridad y operaciones:** matriz de RLS y permisos, datos de menores, auditorÃ­a, recuperaciÃ³n, abuso, retenciÃ³n y backups.
5. **DiseÃ±o UX/UI:** sitemap, wireflows, visual direction, tokens, catÃ¡logo de componentes, breakpoints y prototipos de tareas clave.
6. **Arquitectura y migraciÃ³n:** contrato backend, realtime, storage, migraciÃ³n desde datos existentes, rollout/rollback y estrategia de despliegue.
7. **Plan de trabajo:** entregas verticales, dependencias, riesgos, criterios de aceptacion y verificacion. El plan y la arquitectura guian la reconstruccion por flujos.

## 11. Decisiones por confirmar

1. Política de emergencia y fecha de cierre de cambios de plantilla.
2. Criterio exacto para ordenar “Destacados”.
3. ¿El dueño de equipo puede editar escudo/nombre durante un torneo, conservando snapshot, o quedan bloqueados hasta finalizar?

## 12. EspecificaciÃ³n de pantallas y acciones â€” borrador 0.2

La pantalla debe tener un propÃ³sito principal, una acciÃ³n primaria clara, estados de carga/vacÃ­o/error/sin permiso y comportamiento mÃ³vil. Las acciones administrativas se muestran solo donde el rol correspondiente estÃ¡ autorizado.

### PÃºblico y seguidor

| Pantalla | Contenido y acciones principales | Estados y reglas |
|---|---|---|
| Inicio / Descubrir | Tabs En vivo, Hoy, PrÃ³ximos, Recientes; bÃºsqueda por torneo/equipo/jugador; filtros deporte, categorÃ­a, estado, fecha y ciudad; tarjetas con hora local, deporte y estado | Lista paginada con carga incremental, reintento y vacÃ­o que conserva filtros editables; explicar orden de destacados. â€œCerca de mÃ­â€ pide permiso al tocarse; por defecto usar ciudad manual o ranking general, nunca inferir ubicaciÃ³n por IP en la UI |
| BÃºsqueda | Campo de consulta y filtros aplicables; resultados agrupados por torneos, equipos y jugadores | Solo contenido pÃºblico; vacÃ­o con sugerencias; no revelar privados ni nombres de personas con perfil oculto; slugs viejos redirigen al ID canÃ³nico si cambia el nombre |
| Mis torneos | Favoritos guardados localmente, en curso arriba; seguir/dejar de seguir; exportar/importar archivo; crear cuenta para importar/sincronizar | No pedir cuenta; almacenamiento local versionado y deduplicado por ID; si el navegador lo bloquea, informar y ofrecer enlace/exportaciÃ³n; al sincronizar una cuenta se une la lista local con la de cuenta |
| Torneo pÃºblico | Encabezado con organizador/estado; pestaÃ±as Resumen, Partidos, Tabla, Equipos, EstadÃ­sticas, Noticias/Reglamento; seguir/compartir | Privado responde acceso no disponible; pestaÃ±as de estadÃ­sticas indican datos parciales y fecha de actualizaciÃ³n |
| Partido | Marcador, periodo/tiempo, cancha, cronologÃ­a, formaciones/eventos visibles, estado conexiÃ³n y Ãºltima actualizaciÃ³n | Marcador/estado primero en mÃ³vil; conservar Ãºltima lectura al desconectarse, mostrar reconectando/desactualizado y hora de datos; distinguir hora del evento de hora de registro, provisional/oficial/corregido, suspendido/reanudado/finalizado; enlace compartible profundo |
| Equipo | Identidad del club y sus participaciones; plantilla/stats en contexto del torneo | No combinar automÃ¡ticamente estadÃ­sticas entre torneos |
| Jugador | Nombre visible, equipo/torneo activo, cifras y partidos/eventos fuente | Sin datos no equivale a cero; mostrar cobertura, ventana temporal, origen y actualizaciÃ³n de estadÃ­sticas; privacidad configurable por torneo; no mostrar datos de contacto/documento |
| Organizador pÃºblico | Nombre, torneos pÃºblicos y enlaces | Nunca mostrar email de login sin consentimiento |

### Registro y Ã¡rea de cuenta

| Pantalla | Acciones | Reglas |
|---|---|---|
| Crear cuenta | Nombre, apellido, país, correo, contraseña; alternativa Continuar con Google; aceptar términos y privacidad | Google puede rellenar nombre/apellido; pedir país y los campos que falten. País alimenta la inferencia de zona horaria; no preguntar zona horaria |
| Iniciar sesiÃ³n | Correo + contraseÃ±a o Google; mantener sesiÃ³n; enlace para recuperar por correo | No se solicita telÃ©fono; bloqueo temporal proporcional ante intentos repetidos |
| Perfil | Editar nombre/apellido; cerrar sesiÃ³n; preferencias; solicitar exportaciÃ³n/eliminaciÃ³n | Correo cambia solo con verificaciÃ³n; canal de recuperaciÃ³n actual: correo |
| Inicio de cuenta | Cambiar contexto entre Mis equipos y Torneos que administro; actividad y tareas pendientes | Sin equipos/torneos muestra CTA contextual, no un dashboard lleno de mÃ©tricas vacÃ­as |
| Notificaciones | Invitaciones, decisiÃ³n de plantilla, calendario, cambios de partido | Preferencias y permisos de notificaciÃ³n claros; no depender solo de correo |

### DueÃ±o y administraciÃ³n de equipo

| Pantalla | Acciones | Reglas |
|---|---|---|
| Mis equipos | Crear, abrir, aceptar invitaciÃ³n, reclamar provisional | Mostrar dueÃ±o/administradores y estado de reclamaciÃ³n |
| Perfil de equipo | Nombre, escudo, colores, descripciÃ³n y contacto pÃºblico opcional; editar equipo | Confirmar cambio de identidad si afecta perfiles; cada torneo conserva snapshot aceptado |
| Administradores | Invitar/quitar miembros y asignar propietario/administrador (avanzado) | Transferencia de propiedad requiere aceptaciÃ³n y auditorÃ­a |
| ParticipaciÃ³n | Ver torneos, estado, prÃ³ximos juegos, plantilla y solicitudes | Cada torneo/categorÃ­a mantiene roster separado |
| Preparar plantilla | AÃ±adir jugador, nÃºmero, posiciÃ³n y campos requeridos por reglas del torneo; guardar borrador y enviar | Prevenir duplicados y dorsales repetidos segÃºn modalidad; mostrar aviso de cierre |
| Solicitar cambio | Elegir alta/baja/correcciÃ³n, motivo y jugador afectado; enviar | No altera plantilla elegible hasta aprobaciÃ³n explÃ­cita del organizador |

### Organizador y creador del torneo

| Pantalla | Acciones diarias | Ajustes avanzados / garantÃ­as |
|---|---|---|
| Centro â€œHoyâ€ | Crear torneo, revisar pendientes, ver partidos de hoy, continuar partido en vivo | Selector de torneo y filtro de fecha; ninguna acciÃ³n destructiva en una tarjeta sin confirmaciÃ³n |
| Crear torneo, paso 1 | Nombre, deporte, modalidad, categoría, país/ubicación, fechas, imagen | Guardado automático; zona horaria inferida del país del perfil y la IP, sin selector manual |
| Crear torneo, paso 2 | Elegir plantilla sugerida de formato y cupos | Avanzado: reglas de desempate, ida/vuelta, clasificaciÃ³n, sanciones y reglas especÃ­ficas |
| Crear torneo, paso 3 | PÃºblico/privado, descripciÃ³n, reglamento, datos pÃºblicos | PÃºblico por defecto; vista previa del portal antes de publicar |
| Equipos | Invitar equipo, aceptar solicitud, crear equipo provisional, revisar estado | Anti-duplicados; cÃ³digo/enlace de reclamaciÃ³n revocable; fusiÃ³n conserva historial |
| Plantillas | Ver pendientes, revisar jugadores/dorsales, aprobar, pedir correcciÃ³n o rechazar con razÃ³n | AprobaciÃ³n crea versiÃ³n congelada; toda decisiÃ³n registra actor y hora |
| Cambios de plantilla | Abrir solicitud, comparar roster vigente/propuesto, aprobar/rechazar con motivo | El organizador es autoridad decisora; aprobaciÃ³n crea nueva versiÃ³n efectiva y preserva anterior |
| Calendario | Generar borrador, mover partido, asignar sede/fecha/hora, publicar | Validar descansos/duplicados/conflictos; reprogramaciÃ³n registra anterior/nuevo y notifica afectados |
| Partido en vivo | Iniciar, seleccionar evento, elegir equipo/jugador, confirmar, deshacer reciente, pausar/finalizar | Solo organizador autorizado registra en vivo; confirmar operaciones crÃ­ticas; correcciÃ³n posterior exige motivo y queda en auditorÃ­a |
| Cierre del partido | Revisar resumen y eventos, declarar final, corregir por permiso | EstadÃ­sticas y tabla se recalculan; resultado corregido conserva historial anterior |
| Publicaciones | Crear aviso/noticia y adjuntar medios/reglamento | ModeraciÃ³n, permisos, visibilidad de adjuntos |
| Ajustes del torneo | Editar estado, staff/roles, privacidad, reglas, datos publicados | Cambios que afectan partidos/plantillas activas advierten el impacto y requieren confirmaciÃ³n |

## 13. Contrato de acciones y transiciones

| AcciÃ³n | QuiÃ©n | PrecondiciÃ³n | Resultado persistente | ReversiÃ³n / auditorÃ­a |
|---|---|---|---|---|
| Crear torneo | Cuenta | Campos mÃ­nimos vÃ¡lidos | Torneo en `draft` | Se puede archivar; no borrar si ya hay partidos/eventos |
| Publicar torneo | Organizador | Reglas y datos mÃ­nimos completos | `registration` o estado elegido; portal pÃºblico/privado | Despublicar con confirmaciÃ³n y log |
| Enviar plantilla | Administrador equipo | InscripciÃ³n vÃ¡lida, jugadores/dorsales validados | Nueva versiÃ³n `submitted` | Retirar antes de revisiÃ³n segÃºn polÃ­tica |
| Aprobar plantilla | Organizador | Plantilla enviada | VersiÃ³n `approved` y congelada | Cambio posterior solo como nueva solicitud/versiÃ³n |
| Solicitar modificaciÃ³n | Administrador equipo | ParticipaciÃ³n activa | `change_request pending` | Puede retirar antes de decisiÃ³n |
| Aprobar/rechazar modificaciÃ³n | Organizador | Solicitud abierta | Nueva versiÃ³n o rechazo con razÃ³n | DecisiÃ³n auditada; nueva solicitud si se necesita otro cambio |
| Generar calendario | Organizador | Equipos elegibles y formato vÃ¡lido | Partidos en `scheduled` | Borrador regenerable antes de publicar; luego cambios manuales auditados |
| Registrar evento | Organizador | Partido `live`, jugador pertenece al roster elegible | Evento append-only y proyecciÃ³n actualizada | Deshacer breve o evento de correcciÃ³n con autor/motivo |
| Finalizar partido | Organizador | Partido en curso/suspendido segÃºn regla | Resultado oficial; stats/tabla recalculadas | CorrecciÃ³n autorizada, historial preservado |
| Seguir torneo | Visitante o usuario | Torneo pÃºblico | Local en dispositivo; si cuenta, opciÃ³n de sincronizar en cuenta | Dejar de seguir; sincronizaciÃ³n con resoluciÃ³n de duplicados |

## 14. Modelo de datos propuesto â€” campos y restricciones principales

Todos los registros usan UUID, `created_at` y `updated_at`; acciones relevantes incluyen `created_by`. Borrado lÃ³gico/retenciÃ³n se decide por tipo de dato. La siguiente lista define alcance conceptual, no SQL final.

| Tabla | Campos principales | Restricciones y notas |
|---|---|---|
| `profiles` | `user_id`, `first_name`, `last_name`, `country_code`, `timezone_iana_inferred`, `timezone_inferred_at`, `locale`, email_verified_at, avatar opcional | Correo gestionado por Supabase Auth; no duplicar contraseña; sin teléfono en v1; zona derivada en servidor |
| `organizations` | Fuera de v1; torneos pertenecen directamente al organizador |
| `organization_members` | Fuera de v1 |
| `teams` | name, nombre, slug, escudo, colores, descripciÃ³n, visibilidad/contacto pÃºblico | Club persistente; no contiene roster de torneo |
| `team_members` | team_id, user_id, role, status | Un propietario activo mÃ­nimo; invitaciones Ãºnicas y revocables |
| `entry_players` | entry_id, nombre visible, foto opcional, created_by | Identidad de jugador limitada a esa participación/torneo; sin perfil deportivo global ni DOB/documento/teléfono/dirección |
| `tournaments` | organizer_user_id, nombre/slug, sport, discipline, dates, `timezone_iana` inferida, venue/location, visibility, status, ruleset_version | Zona inicial copiada del perfil del organizador; se recalcula al cambiar país/ubicación, nunca se pide manualmente |
| `tournament_categories` | tournament_id, nombre, rama/gÃ©nero opcional, rangos de edad opcionales, cupos | CategorÃ­a contiene fase/participaciÃ³n propias |
| `tournament_entries` | tournament_id, category_id, team_id nullable, provisional_team_name, snapshot de club, status, registration_mode_override, claim_token_hash/expires_at/consumed_at/revoked_at | Unique parcial por team_id; provisional homónimo solo genera advertencia; token de un uso |
| `roster_versions` | entry_id, version, status, submitted_by, reviewed_by, reviewed_at, lock_at, decision_reason | Una sola versiÃ³n vigente aprobada por entry; versiones aprobadas inmutables |
| `roster_players` | roster_version_id, entry_player_id, display_name_snapshot, photo_asset_id, jersey_number, public_visibility | Unique player/dorsal dentro de la versión cuando aplican; elegibilidad por versión |
| `roster_change_requests` | entry_id, from_version, proposed_version, reason, requester, decision, decided_by | Solo organizador decide; append-only decisiÃ³n/historial |
| `stages`, `groups` | tournament/category, type, sort_order, rules, group membership | Transiciones y cupos validados contra formato |
| `venues` | tournament_id, name, country_code, address_public, timezone_iana_inferred, capacity | Zona inferida automáticamente con país/IP; dirección pública opcional |
| `matches` | tournament/category/stage/group, home/away entry, scheduled_at, venue, status, score projection, period/clock state | Diferentes deportes pueden usar marcador tipado o proyecciÃ³n JSON validada por ruleset |
| `match_events` | match_id, event_type, team_entry, roster_player, period/clock, payload, occurred_at, recorded_at, actor_id, reverses_event_id | Append-only; evento vÃ¡lido requiere pertenencia al roster y tipo permitido por deporte |
| `match_corrections` | match_id, reason, actor, previous_snapshot, new_snapshot | Para cambios de estado/score fuera del deshacer corto |
| `standings` | tournament/category/group/entry, stats JSON por deporte o columnas comunes + sport detail | ProyecciÃ³n reconstruible; desempates segÃºn ruleset versionado |
| `player_tournament_stats` | tournament/category/entry_player, sport, stats JSON validado por schema_version, coverage/event counts | Única por contexto + entry_player; reconstruible desde eventos oficiales |
| `audit_log` | actor, action, resource_type/id, before/after, reason, timestamp | Sin secretos; acceso restringido a autorizados |
| `media_assets` | owner, storage_key, visibility, mime, size, consent_status | URLs firmadas para privado; validaciÃ³n de archivo y metadatos |
| `announcements` | tournament_id, author, title, body, published_at, visibility | Permisos y estados borrador/publicado/archivado |
| `follows` | user_id, tournament_id, created_at | Solo cuentas autenticadas; anÃ³nimo permanece en local storage |

### ConfiguraciÃ³n deportiva separada

Compartido: participantes, inscripciÃ³n, categorÃ­as, fases, calendario, permisos, estados, publicaciÃ³n y auditorÃ­a.

- FÃºtbol: periodos/duraciÃ³n, prÃ³rroga, penales, gol, autogol, tarjeta amarilla/roja, sustituciÃ³n, alineaciÃ³n, reglas de puntos/desempate.
- Baloncesto: cuartos/periodos, reloj, puntos 1/2/3, faltas, tiros libres, rebotes, asistencias, pÃ©rdidas, sustituciones y desempates propios.
- BÃ©isbol: innings, carreras, hits, errores, outs, lanzadores/bateadores, entradas y desempates; marcador por inning y box score.

El formato competitivo (liga/grupos/eliminaciÃ³n) se valida junto a las reglas de cada deporte. En la primera especificaciÃ³n se decidirÃ¡n quÃ© eventos son obligatorios y cuÃ¡les opcionales para no crear formularios de anotaciÃ³n inmanejables.

## 15. Reglas de estado y operaciÃ³n que aplican a todas las pantallas

### Estados de torneo

`draft â†’ registration â†’ active â†’ finished`; `cancelled` y `archived` son finales administrativos. `registration` y `active` pueden ser pÃºblicos o privados. Publicar, cerrar inscripciones, activar, finalizar y cancelar requieren una confirmaciÃ³n con explicaciÃ³n del impacto. Un torneo no se elimina fÃ­sicamente si tiene inscripciones, partidos o eventos.

### Estados de participaciÃ³n y plantilla

- ParticipaciÃ³n: `invited`, `requested`, `accepted`, `rejected`, `withdrawn`, `disqualified`.
- Plantilla: `draft â†’ submitted â†’ changes_requested â†’ submitted â†’ approved/locked`; tras aprobaciÃ³n, correcciones son `change_requests` que solo el organizador del torneo decide.
- Aceptar la participaciÃ³n y aprobar la plantilla son decisiones distintas. Un equipo puede ser aceptado pero no elegible hasta que tenga plantilla aprobada.
- El organizador fija fecha/hora de cierre de inscripciÃ³n y plantilla antes de publicar; cambios posteriores son excepciones auditadas. El formato define cupos y si se habilita lista de espera.
- Un cambio aprobado crea una versiÃ³n nueva con `effective_at`. Por defecto rige para partidos futuros; no modifica elegibilidad histÃ³rica de partidos iniciados/finalizados. El organizador puede rechazar cambios mientras un partido de ese equipo estÃ© en curso.
- El cierre de plantilla bloquea ediciÃ³n directa; baja por lesiÃ³n/renuncia y reemplazo usan el mismo proceso. La regla del torneo decide lÃ­mites, sanciones y si hay sustitutos de emergencia.

### Estados de partido y eventos en vivo

Partido: `scheduled â†’ live â†’ finished`; puede pasar por `postponed`, `suspended`, `abandoned` o `forfeit` segÃºn reglas. Suspender conserva marcador/eventos; reanudar registra quiÃ©n/cuÃ¡ndo y continÃºa desde el estado deportivo guardado. Cancelar o dar forfait solicita motivo y actualiza tabla segÃºn reglas publicadas.

En v1, solo el usuario creador/organizador propietario del torneo puede iniciar, pausar, reanudar, anotar, revertir/finalizar y corregir. No hay concurrencia de varios anotadores; un bloqueo de ediciÃ³n por partido evita dos sesiones del mismo organizador pisÃ¡ndose. Cada comando incluye clave idempotente para que reintentar por mala red no duplique goles/eventos. Deshacer es posible solo durante una ventana corta de confirmaciÃ³n; fuera de ella se agrega correcciÃ³n con motivo, sin borrar el evento original. El lÃ­mite de la ventana se decidirÃ¡ al diseÃ±ar prototipo de anotaciÃ³n.

El pÃºblico ve el Ãºltimo snapshot confirmado. La interfaz de torneo mostrarÃ¡ momento de Ãºltima actualizaciÃ³n y frescura (actualizado / reconectando / desactualizado), sin inventar un reloj que parezca oficial. Si no llegan datos, conserva el Ãºltimo marcador y permite reintentar. Cualquier meta de latencia se fijarÃ¡ segÃºn el realtime/infra elegido; no se anuncia â€œtiempo realâ€ si no puede medirse.

### Identidad del jugador y reclamaciÃ³n de equipos

No se fusionan automÃ¡ticamente dos jugadores solo por coincidir en nombre. El organizador puede registrar una ficha deportiva mÃ­nima por plantilla; vincular a la misma persona entre torneos serÃ¡ opcional y requerirÃ¡ revisiÃ³n para evitar duplicados o exponer datos. Una correcciÃ³n de identidad preserva eventos y estadÃ­sticas mediante reasignaciÃ³n auditada. Foto/nombre pÃºblico de menor quedan apagados por defecto hasta que el torneo habilite publicaciÃ³n y exista autorizaciÃ³n aplicable.

Los equipos provisionales usan token aleatorio no reversible almacenado como hash, vence y puede revocarse; se consume una sola vez. ReclamaciÃ³n vincula `team_id` a la participaciÃ³n provisional sin reemplazar la plantilla, snapshot, historial o estadÃ­sticas de esa ediciÃ³n. Una participaciÃ³n provisional requiere una clave de identidad para impedir duplicados aunque `team_id` todavÃ­a sea nulo.

### Reglas por deporte y esquema de estadÃ­sticas

Cada torneo selecciona un deporte y una versiÃ³n de reglas inmutable al iniciar la competiciÃ³n. FÃºtbol y baloncesto pueden usar el marcador visible principal mÃ¡s segmentos por periodo; bÃ©isbol requiere score por inning y box score. Eventos y estadÃ­sticas se validan contra un schema versionado por deporte; no confiar en JSON libre. Las proyecciones de tabla/estadÃ­sticas se reconstruyen desde eventos aceptados y resultados oficiales. Cada perfil estadÃ­stico indica campos capturados y cobertura temporal; cifras sin registro se presentan como â€œsin datoâ€, no como cero.

Las pantallas de tabla/calendario deben contemplar empate en clasificaciÃ³n, byes, retirada, forfait, partido suspendido y desempates configurables antes de publicar. El generador solo ofrece las combinaciones que puede validar; no publica automÃ¡ticamente partidos hasta que el organizador revise el borrador.

## 16. Estado de especificación

El primer borrador cubre roles, flujos, pantallas, reglas por deporte, modelo de datos, privacidad, seguridad y sistema visual. La revisión con usuarios ahora debe afinar los defaults y reglas que aparecen al final; esta fase sigue siendo diseño y no código.

## 17. Profundización por deporte

El modo de anotación separa acciones frecuentes a un toque de “Más eventos”. El anotador identifica equipo/jugador, revisa el evento y confirma. Los eventos alimentan resultado y estadísticas; estas no se editan por separado.

| Deporte | Configuración | Eventos live | Estadísticas derivadas |
|---|---|---|---|
| Fútbol | 11, 7 o sala como modalidad; periodos, duración, descanso, prórroga/penales y límite de cambios | Gol, autogol, penal, tarjetas, sustitución, inicio/fin de periodo, suspensión y nota | Goles, asistencias si se capturan, tarjetas, titularidades y porterías en cero del equipo; minutos solo si se registran |
| Baloncesto | 5x5/3x3; periodos, reloj, prórroga y faltas límite | Canasta 1/2/3, tiro, rebote, asistencia, robo, bloqueo, pérdida, falta, tiro libre, sustitución, tiempo fuera y periodo | Puntos, rebotes, asistencias, robos, bloqueos, pérdidas, faltas, intentos/convertidos y porcentajes; minutos si la captura es fiable |
| Béisbol | Entradas, extra innings, límite de carreras, local/visitante, orden al bate y empate | Turno al bate (hit/out/base por bolas/golpeado/error/sacrificio), carrera, RBI, robo, strikeout, cambio de pitcher/defensa y cierre de entrada | Box score: AB, R, H, RBI, BB, SO, AVG/OBP/SLG derivados; pitcheo: IP, H, R, ER, BB, SO; equipo: carreras por inning, hits y errores |

Son perfiles configurables, no reglamento oficial cerrado. El resultado básico funciona aunque no se capturen estadísticas detalladas. Eventos y estadísticas se validan contra reglas versionadas por deporte; nada de JSON libre sin esquema. Fútbol 7 y sala usan reglas propias. La interfaz no debe obligar a registrar un jugador para confirmar un gol/carrera: permitir “jugador desconocido” con advertencia de estadística incompleta.

### Flujo de anotación en vivo

1. Desde Hoy, el organizador toca **Iniciar partido**, revisa equipos, rosters aprobados y hora.
2. Consola con marcador grande, periodo/reloj del deporte y 4–6 acciones frecuentes visibles sin scroll en móvil.
3. Seleccionar equipo y jugador cuando aplique; confirmar y actualizar proyección.
4. Mostrar feedback y “Deshacer” durante ventana breve (el valor se decide al prototipar). Después, corregir con motivo sin borrar el original.
5. En mala red, distinguir pendiente de confirmado; enviar con clave idempotente al reconectar para no duplicar eventos.
6. Medio tiempo/periodo permite revisar resumen; suspender pide razón y reanudar conserva estado.
7. Finalizar abre acta; confirmar resultado oficial y recalcular tabla/statísticas.
8. Correcciones oficiales mantienen snapshot anterior y actualizan la cronología con marca de corrección.

## 18. Matriz de privacidad y permisos

| Dato/recurso | Visitante | Organizador | Dueño/admin equipo | Regla propuesta |
|---|---|---|---|---|
| Torneo público, reglas, calendario, marcador | Leer | Crear/editar propio | Leer | Compartible e indexable |
| Torneo privado | No confirmar existencia | Acceso total | Solo si está invitado/participante | URL protegida; respuestas indistinguibles de recurso inexistente |
| Perfil público del equipo | Leer campos publicados | Usar snapshot de torneo | Editar perfil permanente | Contactos apagados por defecto |
| Nombre/foto de jugador | Solo si torneo lo publica | Administrar publicación del torneo | Ver roster propio | Publicación de menores apagada por defecto hasta autorización/consentimiento aplicable |
| Documento, correo/teléfono de jugador, salud | Nunca | No se recopilan en v1 | No se recopilan en v1 | Fuera de alcance |
| Roster privado/pendiente | No | Revisar | Ver roster de equipo propio | RLS por recurso |
| Evento live pendiente de confirmar | No | Operador ve estado pendiente | No | Solo publicar tras confirmación del servidor |
| Email de cuenta | Nunca | No por defecto | No por defecto | No exponer credenciales en perfiles |

La ficha de jugador requiere solo nombre y foto opcional. La plataforma no pide fecha de nacimiento. En menores, permitir ocultar foto/nombre en perfil público y obtener autorización aplicable antes de publicar; el detalle legal depende del país de lanzamiento.

## 19. Kit visual y dirección de arte

### Propuesta visual

Una **mesa editorial de competición**: títulos y marcadores con tipografía deportiva condensada; texto y tablas con sans muy legible; superficies claras tipo papel para leer calendario; tinta azul noche/verde oscuro para navegación; lima reservado para “En vivo” y coral para alertas. Líneas de cancha y estructura de scoreboard como lenguaje de datos. Evitar el dashboard genérico de tarjetas, gradientes decorativos y 3D pesado como identidad principal.

| Token | Valor inicial | Uso |
|---|---|---|
| Canvas | `#F5F4EF` | Fondo de lectura |
| Surface | `#FFFFFF` | Formularios y paneles |
| Ink | `#14221D` | Texto y navegación |
| Muted | `#66736C` | Texto secundario (validar contraste) |
| Line | `#D9DED7` | Bordes/divisores |
| Live | `#D8FF3E` | Estado live junto a etiqueta/icono |
| Action | `#176B50` | CTA/selección |
| Alert | `#C94D3B` | Error/alerta junto a texto |
| Space | 4/8/12/16/24/32/48/64 px | Escala de separación |
| Radius | 6/12/20 px | Campo/superficie/diálogo |
| Motion | 120–220 ms | Feedback breve, respetar movimiento reducido |

La paleta es una propuesta que falta validar en prototipo y contraste AA. Modo oscuro puede llegar luego. Tipografías requieren revisar licencia/disponibilidad antes de escoger familia.

### Kit reutilizable obligatorio

Foundation: `PageShell`, `SectionHeader`, `Stack`, `Grid`, `Divider`. Acción: `Button` primary/secondary/tertiary/danger/icon, `IconButton`, `LinkButton`, `MenuButton` (tres puntos), diálogo de confirmación. Formulario: texto, contraseña, búsqueda, select/combobox, fecha/hora (zona automática, sin selector), textarea, checkbox, radio, switch, uploader, ayuda/error. Feedback: badge, toast, alerta, progreso, skeleton, empty/error, offline y última actualización. Deporte: `MatchCard`, `Scoreboard`, `PeriodScore`, `LiveTimeline`, `EventComposer`, `TeamIdentity`, `RosterTable`, `StandingsTable`, `StatsTable`, `Bracket`, `CalendarGrid`. Navegación: header público, nav móvil, sidebar admin, selector de torneo, tabs, breadcrumbs, filtros y paginación. Overlays: dialog/drawer/popover/tooltip; no apilar modales.

Cada componente define estados hover/focus/active/disabled/loading/error/success/offline, teclado, lector, nombre accesible, target táctil y comportamiento responsive. Cada control de cada pantalla debe salir del kit o documentar su excepción.

| Viewport | Reglas |
|---|---|
| 320–430 px | Una columna; nav inferior pública; marcador prioritario; acciones táctiles >=44 px; filtros en drawer; tabla con encabezado fijo o filas de detalle |
| 431–1024 px | Dos columnas si mejora lectura; navegación colapsable; formularios por pasos |
| >=1025 px | Sidebar admin; contenido centrado; tabla de columnas completas y panel contextual |

Nunca usar color como único significado; foco visible; respetar `prefers-reduced-motion`; interacción primaria sin hover.

## 20. Contratos backend y seguridad

Las operaciones críticas pasan por servidor/RPC transaccional, no escrituras libres desde cliente. RLS se aplica por relación recurso/miembro, no por un rol global.

| Operación | Comprobación |
|---|---|
| Editar equipo | Sesión + membresía y permiso para ese `team_id` |
| Crear/publicar torneo | Sesión + organizador propietario + estado/reglas válidos |
| Enviar roster | Administrador del equipo propio; crear versión en transacción |
| Aprobar roster/cambio | Organizador del torneo; registro de decisión/motivo |
| Reclamar equipo provisional | Token aleatorio hasheado, vigente, no usado/revocado; vincular y consumir en una transacción |
| Generar/republicar calendario | Organizador; validar formato/elegibilidad/conflictos y guardar revisión |
| Comando live | Organizador propietario; partido `live`; `command_id` único; evento y proyección atómicos |
| Lectura pública | Solo campos publicables de torneos públicos; privados no legibles por slug |
| Archivo privado | URL firmada de corta duración; revisar tipo/tamaño y permisos |

Los enlaces de reclamación expiran, son de un uso y revocables. Una participación provisional requiere clave anti duplicado incluso con `team_id` nulo. Jugadores no se fusionan por nombre; asociación entre torneos es opcional con revisión. Fotos se alojan según visibilidad y no heredan permisos del torneo automáticamente.

## 21. Descubrimiento, ranking y señales

La página pública usa categorías explicables: En vivo; Próximos (hora más cercana); Recientes (actualizados recientemente); Destacados (en vivo + inicio próximo + actividad/follows autenticados). Orden secundario por hora y actualización. Filtros de deporte, categoría, estado y ciudad elegida. IP solo se usa para inferencia automática de zona horaria conforme a la decisión de producto; no para identificar seguidores ni inferir ciudad para discovery. No guardar seguimiento anónimo en backend. El clic de “Cerca de mí” pide permiso explícito; siempre hay alternativa de ciudad manual.

Métricas agregadas: consultas, clics, vistas de torneo, partidos activos, errores de conexión y duración de carga. No crear perfil anónimo a partir de IP. Retención de logs y controles contra abuso se definirán en la implementación.

## 22. Defaults de producto adoptados para completar el diseño

- Configuración de torneo guiada primero; “Avanzado” para reglas menos frecuentes.
- Registro de equipos configurable por torneo: invitación, solicitud pública o ambos.
- Fotos/nombres de jugadores menores no aparecen públicamente por defecto. El organizador puede habilitarlos solo tras declarar que tiene autorización; cada jugador puede ocultarse individualmente.
- Dueños de equipo pueden editar nombre/escudo/colores del club; cada edición conserva su snapshot desde aceptación. Cambiar el snapshot activo requiere solicitud al organizador y queda auditado.
- Después de aprobar roster, el dueño presenta solicitudes; solo organizador decide. Una aprobación entra en vigor para partidos futuros no iniciados; durante live no se cambia elegibilidad. Cupos y fecha de cierre se fijan por torneo.
- “Destacados” ordena primero partidos live, luego próximos por inicio cercano, actualizaciones recientes y follows de usuarios; desempate por hora/actualización. La región solo afecta si se eligió país/ciudad o se autorizó ubicación.
- Modalidades v1: fútbol 11/7/sala; baloncesto 5x5/3x3; béisbol. Softbol queda fuera.
- Lanzamiento web internacional en español e inglés; sin pagos dentro del producto.

## 23. Criterio de salida de diseño

La definición estará lista para implementar cuando flujos, permisos, reglas deportivas, privacidad/RLS y kit visual tengan criterios de aceptación completos. Los defaults están documentados; se puede seguir sin bloquear por preferencias no respondidas.

## 24. Mapas de flujo para revisión

### Seguir torneo sin cuenta y sincronizar después

```mermaid
flowchart TD
  A[Inicio público] --> B[Buscar o filtrar torneo]
  B --> C{¿Es público?}
  C -- No --> D[No aparece en resultados]
  C -- Sí --> E[Portal del torneo]
  E --> F[Ver calendario, tabla, equipos y stats]
  E --> G[Seguir]
  G --> H{¿Storage local disponible?}
  H -- Sí --> I[Guardar follow local por tournament ID]
  H -- No --> J[Informar y ofrecer compartir/exportar]
  I --> K[Mis torneos]
  K --> L[Crear cuenta opcional]
  L --> M[Unir y deduplicar con follows de cuenta]
```

### Crear torneo y publicar

```mermaid
flowchart TD
  A[Crear torneo] --> B[Datos base + deporte único]
  B --> C[Categorías y reglas del deporte]
  C --> D[Formato competitivo guiado]
  D --> E[Inscripción: invitación/solicitud]
  E --> F[Privacidad + contenido público]
  F --> G[Vista previa]
  G --> H{Validación completa}
  H -- No --> C
  H -- Sí --> I[Guardar borrador]
  I --> J[Publicar e iniciar inscripción]
  J --> K[Portal público o protegido]
```

### Participación y congelación de roster

```mermaid
flowchart TD
  A[Organizador agrega/invita equipo] --> B{¿Equipo con cuenta?}
  B -- Sí --> C[Cuenta acepta invitación]
  B -- No --> D[Crear equipo provisional + token de reclamación]
  C --> E[Preparar roster de esta edición]
  D --> E
  E --> F[Enviar versión]
  F --> G[Organizador revisa]
  G -->|Aprobar| H[Versión aprobada e inmutable]
  G -->|Cambios requeridos| I[Dueño edita borrador y reenvía]
  I --> F
  H --> J[Dueño solicita cambio posterior]
  J --> K[Organizador aprueba o rechaza con motivo]
  K -->|Aprobar| L[Nueva versión con vigencia]
  K -->|Rechazar| H
```

### Partido en vivo

```mermaid
flowchart TD
  A[Partido programado] --> B[Organizador inicia]
  B --> C[Consola del deporte]
  C --> D[Elegir evento/equipo/jugador]
  D --> E[Confirmar comando idempotente]
  E --> F{Servidor lo confirmó}
  F -->|Sí| G[Actualizar marcador, timeline y stats]
  F -->|No/red caída| H[Marcar pendiente; reintentar sin duplicar]
  G --> I{¿Corregir?}
  I -->|Ventana de deshacer| J[Revertir con historial]
  I -->|Después| K[Corrección con motivo]
  I -->|No| L{¿Fin del partido?}
  J --> C
  K --> C
  L -->|No| C
  L -->|Sí| M[Revisar acta y finalizar]
  M --> N[Resultado oficial + tabla recalculada]
```

## 25. Alcance de v1 y fuera de alcance

**Incluido:** app web internacional con UI español/inglés; cuentas (correo/contraseña, Google); torneos de fútbol 11/7/sala, baloncesto 5x5/3x3 y béisbol; publicación pública/privada; seguir sin cuenta; perfiles de equipo; roster por torneo con aprobación/versionado; invitaciones y solicitudes públicas configurables; calendario y formatos comunes; marcador en vivo operado por organizador; estadísticas por deporte; tablas, historial, fotos con permisos y noticias básicas.

**No incluido en v1:** cobros/pagos, marketplace, apuestas, chat abierto entre usuarios, streaming de video, seguimiento por IP, perfiles de jugador con cuenta obligatoria, estadísticas avanzadas no capturadas como tracking automatizado, edición live delegada, multideporte dentro del mismo torneo.

**Decisión de alcance:** torneos sin pago dentro de la app; cualquier cuota que el organizador gestione externamente no forma parte del flujo ni del modelo de pago del producto.

## 26. Internacionalización español/inglés

- Selector visible ES / EN; recordar preferencia local sin registro y guardarla en perfil con cuenta. Defecto inicial: idioma del navegador si hay traducción; en caso contrario español. No traducir nombres de equipos, personas o contenido del organizador automáticamente. En registro pedir país (selector buscable); inferir zona horaria IANA usando país + IP, guardar el resultado y no mostrar pregunta/selector de zona horaria.
- Rutas indexables prefijadas por locale (`/es/...`, `/en/...`) con canonical común para la entidad y hreflang; el ID/slug del recurso no debe cambiar su identidad al traducir.
- UI, validaciones, estados, emails y formatos deben existir en ambos idiomas. Eventos se almacenan en UTC; usar la zona IANA inferida del perfil/país para crear y mostrar calendario, con fechas localizadas. La zona no se solicita ni se cambia en un campo manual.
- El organizador puede escribir nombre/descrición del torneo en un idioma y añadir traducción opcional; si falta, mostrar contenido original con etiqueta de idioma, nunca texto ficticio traducido.
- Reglas deportivas, nombres propios y números no dependen del idioma. No concatenar frases traducibles por fragmentos.
- Fechas, nombres y números llevan locale formatting; formato de béisbol/puntuación mantiene convención legible y etiqueta explícita.

## 27. Flujo de invitación y solicitud de inscripción

1. Organizador define modo por torneo/categoría: **invitación**, **solicitud pública** o **ambos**, cupo, ventana de solicitud y datos mínimos requeridos.
2. Invitación: se busca un equipo ya creado o se crea una entrada provisional; se envía enlace autenticado con expiración. Administrador del equipo acepta/rechaza. Aceptar no aprueba roster.
3. Solicitud pública: la persona solicita debe iniciar sesión con correo/contraseña o Google para dejar responsable identificable. Elige un equipo administrado; si aún no tiene equipo, puede proponer uno nuevo con nombre y contacto básico de cuenta, quedando como provisional.
4. Organizador revisa resumen de equipo/categoría y acepta, rechaza con razón o deja en espera. No se exponen solicitudes de otros equipos.
5. Aceptada: se abre la tarea “Enviar plantilla”. Participación permanece “Aceptada / roster pendiente” hasta que el organizador apruebe roster; luego es elegible para fixture.
6. Cupos completos: nuevas solicitudes van a lista de espera si el organizador la habilitó; al abrir cupo se ofrece al siguiente por orden de solicitud, con vencimiento configurable.
7. Cerrar registro impide nuevas solicitudes, pero deja a organizador revisar las existentes; reabrir requiere confirmar impacto en calendario.

## 28. Registro de cuenta y recuperación

**Registro email:** nombre, apellido, país, correo, contraseña; verificación de correo antes de acciones administrativas. **Google:** OAuth, solicitar consentimiento mínimo; completar nombre/apellido/país que falte. El país es requerido para inferencia automática de zona horaria con IP. No solicitar teléfono en v1. Una identidad con mismo correo debe enlazarse con verificación, no crear dos cuentas paralelas.

Recuperación: “Olvidé mi contraseña” envía enlace de un solo uso a correo verificado; respuesta genérica para evitar enumerar cuentas; expiración, revocación de sesiones y feedback de éxito/error. Cambio de correo requiere verificar dirección nueva y notificar dirección anterior. Borrado de cuenta requiere confirmar, exportar si solicita y resolver propiedad de equipos/torneos (transferir o cerrar) para no dejar recursos huérfanos.

## 29. Relaciones de dominio

```mermaid
erDiagram
  AUTH_USER ||--|| PROFILE : has
  AUTH_USER ||--o{ TEAM_MEMBER : joins
  TEAM ||--o{ TEAM_MEMBER : has
  TEAM o|--o{ TOURNAMENT_ENTRY : participates
  TOURNAMENT ||--|{ CATEGORY : contains
  CATEGORY ||--o{ TOURNAMENT_ENTRY : accepts
  TOURNAMENT_ENTRY ||--o{ ROSTER_VERSION : owns
  ROSTER_VERSION ||--o{ ROSTER_PLAYER : lists
  ENTRY_PLAYER ||--o{ ROSTER_PLAYER : appears_as
  TOURNAMENT ||--o{ STAGE : has
  STAGE ||--o{ GROUP : splits
  TOURNAMENT_ENTRY ||--o{ GROUP_ENTRY : assigned
  STAGE ||--o{ MATCH : schedules
  MATCH ||--o{ MATCH_EVENT : records
  ROSTER_PLAYER ||--o{ MATCH_EVENT : attributed_to
  MATCH ||--o{ MATCH_RESULT_REVISION : corrected_by
  TOURNAMENT ||--o{ ANNOUNCEMENT : publishes
  TOURNAMENT ||--o{ FOLLOW : followed
  AUTH_USER ||--o{ FOLLOW : saves
```

**Claves de identidad:** un `team` es el club permanente; `tournament_entry` es su participación en una categoría/edición; `roster_version` es plantilla versionada para esa participación; `roster_player` es elegibilidad+dorsal+snapshot de nombre para esa versión. Eventos deportivos apuntan al `roster_player` concreto para preservar el equipo y dorsal histórico aun si después cambia perfil.

**Provisional:** una `tournament_entry` puede existir con `team_id` nulo y `provisional_team_name`; no es una entidad aparte. El token de reclamación vive en esa entrada, se guarda como hash, expira, se consume una vez y puede revocarse. Un nombre coincidente solo advierte duplicado, no bloquea clubes homónimos; la colisión la resuelve el organizador.

**Snapshot del equipo:** cuando la participación se acepta se guarda `team_name_snapshot`, `logo_snapshot`, `colors_snapshot`. Cambiar el perfil del club actualiza el equipo para futuros torneos; una edición activa no cambia retroactivamente el aspecto de tabla, calendario o acta. El organizador puede pedir un cambio de snapshot, visible en auditoría.

**Estadísticas:** el agregado de jugador se calcula por torneo/categoría; no hay perfil global obligatorio. Vincular a la misma persona en ediciones diferentes queda optativo y no es clave primaria deportiva. La atribución de evento y stats usa la entrada de roster/torneo correspondiente.

## 30. Contratos de campos y constraints críticos

### Perfil, equipo y membresía

- `profiles`: PK/FK `user_id → auth.users.id`; `first_name`, `last_name` no vacíos; `locale` (`es`, `en`); `created_at`, `updated_at`. Email y password se quedan en Auth.
- `teams`: UUID, `name`, `slug`, `country_code`, `logo_asset_id`, `primary_color`, `secondary_color`, `description`, `public_contact` nullable, `status`, timestamps. Slug normalizado único por país; membresía owner en `team_members` es fuente de verdad; no borrar si aparece en entradas históricas.
- `team_members`: PK compuesto team+user; `role` owner/admin/editor; `status` invited/active/revoked; timestamps. Solo un owner activo; transferir propiedad con aceptación.
- `entry_players`: UUID, `entry_id`, `display_name`, `photo_asset_id` nullable, created_by; identidad deportiva solo dentro de una participación, sin cuenta ni perfil global. El dueño/admin de equipo edita borrador; para entrada provisional administra organizador hasta reclamación.

### Competición

- `tournaments`: `organizer_user_id`, `name`, `slug`, `sport`, `discipline`, `locale_default`, `timezone`, `starts_on`, `ends_on`, `visibility`, `registration_mode`, `registration_opens_at`, `registration_closes_at`, `status`, `ruleset_version`, `description`, `published_at`. Slug único global por idioma o una sola entidad canonical con alias traducidos.
- `tournament_categories`: torneo, nombre, rama opcional, edad categórica si se decide (no fecha de nacimiento individual), cupos, reglas específicas y `sort_order`.
- `tournament_entries`: `tournament_id`, `category_id`, `team_id` nullable, `provisional_team_name`, snapshot de club, `entry_status`, `registration_mode_override` nullable, origen, applicant_user_id, accepted_at, withdrawn_at, claim_token_hash/expires_at/consumed_at/revoked_at. Partial unique por team; tokens de reclamación one-time y expirables.
- `stages`: tipo league/groups/knockout/custom constrained; reglas por versión, secuencia y condición de avance. Evitar configuraciones no soportadas por el generador.
- `groups`: stage_id, nombre, orden; `group_entries` (entry_id, group_id) evita almacenar equipo global donde hace falta participación.
- `matches`: tournament/category/stage, home/away `entry_id`, kickoff UTC, timezone IANA inferida congelada, venue nullable, round, state, score/schema version, per-sport state, published_at. Validar local != visitante y misma categoría/fase; unicidad de fixture por ronda y pares.
- `match_events`: match, idempotency key, sport event code, entry_player nullable, team entry, period/inning/clock, payload validado por schema_version, occurred_at, received_at, actor_id. Append-only; restricción única match+idempotency key. Reversión/corrección va a tabla separada de revisiones, nunca se muta evento original.
- `match_results`: marcador official/provisional, finalized_by/at y revisión. Cada corrección agrega `match_result_revision` con valor anterior/nuevo/motivo/autor.
- `standings`: una fila por etapa/grupo/entrada; common fields PJ/W/D/L/points_for/against/table_points; `sport_metrics` validadas, position, updated_at. Unique stage/group/entry; recalculable por función.
- `player_tournament_stats`: tournament/category/entry_player, deporte y versión de schema, datos agregados, cobertura/event counts; única por entry_player/contexto (no por roster version), reconstruible desde eventos.

### Roster, permisos, contenido y seguimiento

- `roster_versions`: UUID, entry, monotonically increasing version, state, submitted_by/at, reviewed_by/at, `locked_at`, reason, `effective_at`; nunca editar una versión aprobada.
- `roster_players`: roster_version_id, entry_player_id, jersey_number, name/photo snapshots, public_visibility, consent status. La versión aprobada es immutable; submit requiere al menos un jugador, borrador puede tener cero. Unique dorsal y entry_player por versión.
- `roster_change_requests`: entry, base_version, proposed_version, requester, reason, decision, decided_by, decision_reason, `effective_at`, timestamps; no borrar solicitudes rechazadas.
- `tournament_staff`: tournament/user/role/status; v1 solo propietario-organizador tiene capacidad live; el modelo puede representar moderador/read-only sin habilitar edición live.
- `audit_log`: actor, resource, action, timestamp, reason, before/after sanitizado, request_id; append-only.
- `follows`: user+tournament unique para usuarios autenticados. Invitado persiste localmente en browser schema versionado; no tabla anon server.
- `media_assets`: owner, bucket/key, mime, bytes, hash, visibility, consent/authorization, upload state. El objeto no es público solo por estar vinculado a tournament público.
- `announcements`: tournament, author, locale, title/body, visibility, state, publish time. Si no hay traducción, original marcado con su idioma.

Todos los delete flows deben decidir hard-delete vs anonymize vs retain per table; no cascade desde `auth.users` debe borrar resultados oficiales y auditoría de torneo.

## 31. Regla de inferencia de zona horaria (decisión de producto)

**No preguntar la zona horaria en ninguna pantalla.** En registro, el usuario elige su país; el servidor usa ese país junto con la IP de la solicitud para inferir la zona IANA más cercana y guardar resultado + momento de inferencia. No hay campo de edición manual de timezone.

- Derivar en servidor con base de geolocalización por IP que limite la precisión a zona/ciudad aproximada y restrinja la coincidencia al país elegido. No enviar IP a servicios de terceros si puede usarse una base local.
- No persistir la IP como perfil ni asociarla a la lista de seguidos; retener solamente país y zona IANA resultante, con el tiempo de actualización necesario.
- Recalcular al crear cuenta y cuando cambie el país. En sesiones siguientes puede actualizarse si cambió la región inferida. Los horarios ya guardados conservan su instante UTC; solo su representación local puede cambiar con la zona inferida más reciente.
- Para torneos, usar como zona de entrada la inferida del organizador y guardar la zona/IANA usada junto al horario de cada partido. La zona del torneo no se vuelve a preguntar. El país de sede forma parte de la ubicación.
- En caso de IP privada/VPN/geo no disponible, usar la zona principal del país seleccionado como fallback automático y mostrar un aviso discreto (“Horario calculado para [país]”); ofrecer corregir el país, no pedir zona horaria.
- Visitantes sin cuenta: inferir país y zona de forma efímera desde la IP para presentar horas locales; no guardar esa inferencia en una identidad anónima.

Esto sigue la decisión de UX del producto. La precisión de la geolocalización IP no es exacta; se minimiza el impacto conservando UTC, permitiendo actualizar país y evitando asociar listas de seguimiento con IP.

## 32. Mapa de rutas y navegación

### Público (sin cuenta)

- `/{locale}` descubre torneos; pestañas En vivo/Hoy/Próximos/Recientes y filtros globales.
- `/{locale}/torneos` o `/{locale}/tournaments` explora torneos; `/{locale}/seguidos` o `/{locale}/following` usa almacenamiento local.
- `/{locale}/torneo/{slug}` identifica torneo; subrutas: `partidos`, `tabla`, `equipos`, `estadisticas`, `noticias`.
- `/{locale}/partido/{id}` es enlace profundo de marcador/timeline.
- `/{locale}/equipo/{slug}` y `/{locale}/jugador/{id}` ofrecen perfiles públicos dentro de una temporada concreta.
- `/{locale}/login`, `/{locale}/registro`, `/{locale}/recuperar` accesibles sin perder la ruta de retorno. Cambiar idioma preserva torneo, filtros y pestaña.

El header público tiene selector ES/EN, búsqueda, botón “Mis torneos” y acción “Crear torneo” que abre login/registro preservando intención. En móvil, navegación inferior Inicio / En vivo / Torneos / Seguidos.

### Cuenta, equipo y organización

- `/{locale}/cuenta`: actividad, invitaciones y tareas.
- `/{locale}/cuenta/equipos`, `/{locale}/cuenta/equipos/nuevo`, `/{locale}/cuenta/equipos/{id}` y subrutas `plantillas`, `administradores`, `torneos`.
- `/{locale}/organizar`: selector de torneos y crear torneo.
- `/organizar/{tournamentId}/hoy`: bandeja operativa.
- Subrutas: `configuracion`, `inscripciones`, `plantillas`, `calendario`, `partidos`, `partidos/{matchId}/live`, `estadisticas`, `publicaciones`, `ajustes`.

Permisos determinan navegación y páginas de fallback; conocer una URL no concede acceso. Back button conserva filtros, pestaña, torneo y scroll cuando corresponda. Los enlaces de email vuelven a la acción pendiente después de autenticar.

## 33. Matriz de permisos

`C` crear, `R` leer, `U` editar, `A` aprobar/decidir; `—` sin acceso. El dueño del recurso sigue siendo responsable aunque conceda membresía.

| Recurso/acción | Visitante | Cuenta | Admin equipo | Organizador propietario |
|---|---:|---:|---:|---:|
| Ver torneo público | R | R | R | R/U |
| Ver torneo privado | — | R si invitado | R si participación invitada | R/U |
| Seguir torneo | Local | C/R/U (sync) | C/R/U | C/R/U |
| Crear equipo | — | C | C | C provisional |
| Editar perfil club | — | Solo si owner | U por team membership | R/snapshot |
| Crear torneo | — | C | C | C |
| Gestionar inscripción | — | — | Solicitar/aceptar invite | A/U |
| Editar roster borrador | — | — | U del equipo | U provisional antes de vinculación |
| Aprobar roster/cambio | — | — | Solicitar | A |
| Publicar calendario | — | — | R | U |
| Operar partido live | — | — | — | U solo torneo propio |
| Corregir resultado oficial | — | — | Solicitar | A/U con razón |
| Editar noticias | — | — | — | U |

Membresía de team no concede permisos de torneo salvo acciones de la inscripción de ese equipo; membresía de organización no debe conceder acceso a todos los torneos por defecto. Un torneo puede tener moderadores de contenido con permiso acotado; live sigue reservado al propietario-organizador en v1.

## 34. Errores, recuperación y notificaciones

### Estados de producto que toda pantalla debe diseñar

- Carga inicial, carga incremental, sin resultados, vacío de primera visita, error recuperable, sin red, datos atrasados, sin permiso, acceso denegado, eliminado/archivado, formulario inválido, guardado pendiente, conflicto de actualización y éxito.
- Errores de formulario aparecen junto al campo, preservan valores ingresados y explican cómo resolverlos.
- Destructivas (cancelar torneo, retirar equipo, borrar foto) explican consecuencias y ofrecen cancelar; cuando se puede, permitir restaurar.
- Si el organizador cambia reglas que afectan jornadas ya generadas, mostrar diferencias y exigir regenerar o mantener fixture actual explícitamente.

### Notificaciones de v1

| Evento | Destinatario | Canales |
|---|---|---|
| Invitación a torneo/equipo | Admin del equipo o cuenta invitada | In-app y email |
| Solicitud recibida/decidida | Organizador y solicitante | In-app y email |
| Plantilla devuelta/aprobada/cambio decidido | Administradores del equipo | In-app y email |
| Partido creado/reprogramado/cancelado | Equipos participantes y seguidores con cuenta | In-app; email configurable |
| Inicio/resultado de partido | Seguidores con cuenta opt-in | In-app; push web luego |
| Cuenta/seguridad | Propietario de cuenta | Email de seguridad |

Visitantes sin cuenta pueden seguir solo para construir su lista local, no significa alertas. No reciben alertas server-side ni se identifican. Notificaciones locales/PWA podrían añadirse después con permiso explícito e independiente; nunca se usa IP como suscripción.

## 35. Arquitectura propuesta y límites de backend

- Frontend: Next.js App Router con páginas públicas renderizadas para indexación y UI cliente aislada para búsqueda interactiva, favoritos locales y consola live. Mantener el límite Server/Client pequeño según docs locales de Next 16.
- Backend: Supabase Auth para email/password y Google; Postgres como fuente transaccional; Storage para escudos/fotos/documentos; Realtime para publicaciones de scoreboard.
- Operaciones críticas en funciones servidor o funciones Postgres transaccionales con validación de actor, estado y clave idempotente. Route Handlers son endpoints públicos y deben autenticar/autorizar cada llamada.
- Datos de lectura pública se sirven mediante vistas/queries que excluyen datos privados. RLS como segunda barrera. No enviar service-role key al cliente.
- Marcador: eventos append-only confirmados + proyección de lectura; reconstrucción y reconciliación de proyección periódica. Si realtime cae, polling/backoff y última actualización. No mantener reloj público que derive incorrectamente del navegador; mostrar reloj deportivo según estado live del organizador.
- Storage: bucket separado para público/privado, chequeo de MIME/tamaño, nombres no adivinables; URLs firmadas para privado. Miniaturas de foto se eliminan conforme a política de recurso.
- Configuración de reglas de deporte versionada en repositorio como esquemas validados. Cada torneo guarda versión/hash para interpretar resultados antiguos después de cambios de código.
- Métricas/observabilidad sin PII innecesaria: latency, error codes, delivery time, acciones críticas y request ID; no escribir correo/IP/token en logs.
- No agregar servidor websocket propio o dependencia 3D en v1 si Supabase Realtime y componentes CSS cubren la necesidad.

## 36. Plan de trabajo después de aprobar el diseño

1. **Fundación:** internacionalización ES/EN, auth país+IP inference, perfiles, tokens del kit y navegación pública.
2. **Descubrimiento:** torneo público, búsqueda/filtros, Mis torneos local, páginas torneo/partido/equipo/jugador.
3. **Equipos:** perfiles club, membresías, invitaciones, provisional/reclamación segura, roster por edición y aprobación versionada.
4. **Torneo:** asistente guiado; deportes/modalidades; inscripción; stages/groups; fixtures configurables; publicación pública/privada.
5. **Operación live fútbol:** primer corte vertical interno de operaciones; consola, eventos/resultados/tablas y corrección auditada.
6. **Baloncesto y béisbol:** integrar schemas/event composers y estadísticas propias; validar conteos/fixtures y reportes. Estas etapas son secuencia de construcción, no alcance reducido.
7. **Cierre de producto:** notificaciones, exportación, medios, optimización móvil, accesibilidad, privacidad y observabilidad. El lanzamiento v1 no se declara completo hasta que fútbol, baloncesto y béisbol tengan flujos live y estadísticas operables.

Cada fase se entrega de extremo a extremo (UI, permisos, persistencia, estados y aceptación). Las pruebas/verificación se acordarán antes de implementar cada fase; no se considera terminado algo que solo tenga UI estática.

## 37. Cierre de inconsistencias de esquema

Esta sección concreta y prevalece sobre cualquier fila anterior del modelo que todavía sugiera relaciones globales.

- **Organizaciones:** fuera de v1. Un usuario es el organizador propietario de sus torneos; no hay entidad organización ni permisos amplios de staff que afecten múltiples torneos.
- **Equipo/owner:** `team_members` es fuente de verdad para propiedad y membresía; `teams.owner_user_id` no se duplica. Transferir propietario es transacción: nuevo propietario acepta, membership anterior cambia y `audit_log` registra ambos. Solo dueño puede invitar administradores; admins editan perfil/roster borrador según permiso; editores no transfieren.
- **Equipo provisional:** no es `teams` hasta que se reclama; existe como una `tournament_entry` con `provisional_team_name` y snapshot. La relación opcional `team_id` aparece al reclamar. Token hash, expiración, uso/revocación y actor viven en `tournament_entry` o tabla `entry_claims`; nombre igual solo avisa, no impide clubes legítimos homónimos.
- **Roster en pasos:** participación puede aceptarse con cero versiones; roster borrador puede estar vacío. Enviar requiere al menos un jugador y validar cupo/dorsales. Aprobar crea versión inmutable con `locked_at`. Para torneo público, estadísticas se calculan desde `entry_player_id` estable (no desde una versión específica). Alta/baja tras aprobación requiere solicitud con estado y `effective_at`; decisiones no retroactivas, excepto corrección de error administrativo con motivo.
- **Inscripción por categoría:** `tournaments.registration_policy` define defaults; `tournament_categories.registration_policy_override` nullable hereda o sobrescribe modo, cupo, fechas y waitlist. Un JSON de reglas solo se acepta bajo schema versionado. `tournament_entries.entry_status`: invited, requested, accepted, waitlisted, rejected, withdrawn, disqualified. `tournament_invitations` guarda destinatario, token hash, expiración, estado/aceptación. `waitlist_offers` mantiene posición, vencimiento y respuesta. No se exponen solicitantes entre sí.
- **Jugador mínimo:** `entry_players` conserva nombre y foto opcional solo en el contexto de esa entrada; `roster_players` versiona dorsal/nombre/foto visible. No hay perfil global de jugador, fecha de nacimiento ni posición obligatoria. El dueño de equipo administra su roster borrador; el organizador administra provisional antes de reclamación. Estadísticas por torneo/categoría no mezclan personas por coincidencia de nombre.
- **Eventos append-only:** `match_events` nunca cambia ni se elimina. `match_event_revisions` contiene event_id, type (reverse/correct), reason, replacement_event_id, actor_id, timestamp. La vista actual excluye eventos anulados por revisiones; cronología muestra marca de corrección. `match_result_revisions` se usa solo para corrección del resultado final no representada por un evento.
- **Partido/torneo owner:** `tournaments.organizer_user_id` es el único owner operativo v1. Transferencia exige aceptación del nuevo usuario y revoca al anterior de inmediato; si el creador pierde acceso, no hay auto-transferencia a organización (no hay organización v1), se requiere recuperación/verificación administrativa. Moderadores no reciben permisos live.
- **Categorías y fixtures:** cada `tournament_entry` pertenece a exactamente una categoría; home/away deben ser entries de esa categoría y no iguales. Byes tienen representación explícita sin fabricar equipo. Forfeit/abandon se registran como estado/resultado oficial con regla del torneo. Fases y partidos guardan `ruleset_version` para reconstrucción.
- **Stats por deporte:** cada proyección tiene `schema_version` propio. En béisbol `match_score_segments` guarda una fila por entrada y lado (runs); box score es proyección por `entry_player_id` y juego. En baloncesto/fútbol los segmentos representan periodos. No aplicar PJ/W/D a formatos donde no corresponde; valores no aplicables son null y no cero.
- **Snapshot y visual histórico:** snapshot de equipo se toma al aceptar participación. El dueño de equipo puede cambiar su marca para otras vistas/torneos. Si pide cambiar snapshot de una edición en curso, el organizador decide y se crea nueva revisión; resultados/actas conservan snapshot vigente en ese momento.

## 38. Matriz mínima de aceptación funcional para v1

| Área | Se considera cubierta cuando… |
|---|---|
| Lectura sin cuenta | Visitante abre torneo/partido/equipo/jugador público por URL; privados no filtran existencia; favoritos quedan locales y nunca se requiere login para leer |
| Registro | Cuenta con nombre/apellido/país/email/password o Google; email verificado antes de administrar; país+IP produce timezone automático; no hay teléfono ni pregunta de timezone |
| Bilingüe | Todas las rutas, estados, errores, emails y navegación están ES/EN; cambio locale mantiene recurso/filtros; horas conservan UTC e IANA inferida y se muestran en contexto |
| Equipo | Admin crea club, define identidad, invita admin, prepara roster distinto por torneo; snapshots no se pisan entre ediciones |
| Inscripción | Cada categoría acepta invitación/solicitud según política; estados, cupo y lista de espera no permiten doble inscripción; link provisional se reclama una vez |
| Roster | Aprobación congela versión; correcciones posteriores siempre tienen solicitud y decisión del organizador; partido live no cambia elegibilidad |
| Torneo guiado | El wizard crea formatos soportados, detecta incompatibilidades, permite vista previa y no publica fixture incompleto |
| Fútbol | 11, 7 o sala como modalidad; periodos, duración, descanso, prórroga/penales y límite de cambios | Gol, autogol, penal, tarjetas, sustitución, inicio/fin de periodo, suspensión y nota | Goles, asistencias si se capturan, tarjetas, titularidades y porterías en cero del equipo; minutos solo si se registran |
| Baloncesto | Periodos, reloj, eventos de anotación y estadísticas/tabla del ruleset seleccionado se registran y recalculan |
| Béisbol | Marcador por entrada, cierre de mitad/inning, score final y box score se persisten y recalculan |
| Live | Organizador único opera; reintentos son idempotentes; público distingue pendiente/confirmado/stale/oficial/corregido; correcciones preservan auditoría |
| Kit | Toda pantalla usa tokens/componentes aprobados; 320px, tablet y desktop no recortan tareas; teclado/lector/reduced motion verificados |
| Seguridad | RLS deniega cruces de equipo/torneo, archivos privados y edición live no autorizada; auditoría no contiene secretos |

Las pruebas de estos criterios se escribirán y ejecutarán en su fase técnica; este documento solo define qué evidencia se exigirá.

## 39. Wireframes de baja fidelidad por tarea

Estas composiciones definen jerarquía, no decoración final. Reusan tokens/componentes del kit. Los controles de cuenta y administración no sustituyen la portada pública.

### Inicio público

**Desktop:** header de marca y navegación; barra horizontal compacta de partidos live (marcador + periodo); debajo, titular editorial “Sigue lo que está pasando” y búsqueda; fila de filtros; dos columnas: lista principal de torneos por estado y bloque lateral “Mis torneos”/próximos. No llenar la primera vista con cuatro métricas decorativas.

**Móvil:** header reducido con logo, búsqueda y ES/EN; carrusel horizontal de marcadores live si existen; tabs Live/Hoy/Próximos; resultados en filas compactas con torneo, deporte, estado y próxima acción; nav inferior Inicio/En vivo/Torneos/Seguidos. Sin carrusel si no hay live.

### Portal de torneo

Masthead con nombre/escudo, deporte/categoría, lugar, fechas, estado y acción Seguir. Si hay partido live, scoreboard ancho antes del contenido. Nav local de pestañas; primera lectura muestra próximos partidos y clasificación actual en paneles compactos, con enlace “ver todo”. En móvil, masthead compacto, marcador visible, tabs desplazables; tabla hace scroll horizontal con columna equipo fija o abre detalle por equipo.

### Partido live público

Marcador y estado en la parte superior, fijo solo mientras se desplaza la cronología; equipo local/visitante y puntos/score; periodo/entrada y reloj solo si la fuente del torneo lo mantiene. Debajo, última actualización y señal Live/Reconectando/Desactualizado; timeline ordenado por tiempo deportivo con anotación corregida y hora de registro secundaria. Si existe box score, tab separado, no encima del marcador. Controles de comentar/editar no aparecen al público.

### Consola live del organizador

**Móvil:** barra superior con botón “Pausar”/“Finalizar”; marcador grande persistente; reloj/periodo por deporte; botones grandes para evento común; selector de equipo/jugador aparece en bottom sheet; bandeja de “pendientes de sincronizar”; último comando con deshacer. Acciones avanzadas en menú contextual. Mantener mínimo una acción primaria reachable con pulgar.

**Desktop:** marcador/estado al centro, acciones de anotación a la izquierda y cronología/edit log a la derecha. Panel de roster elegible accesible sin modal; preview público en pestaña separada. Modal de cierre muestra resumen discrepante antes de publicar.

### Dashboard organizador

Sidebar contextual con torneos; título “Hoy” con fecha calculada en timezone inferido; sección principal de pendientes ordenados por acción urgente (plantillas por revisar, solicitudes, partidos próximos/live); panel lateral de actividad reciente. CTA primario depende del estado: “Crear torneo”, “Revisar solicitudes” o “Abrir partido”. Configuración avanzada no compite en la portada.

### Asistente de crear torneo

Paso 1 Identidad/deporte/categorías/ubicación/fechas; Paso 2 formato sugerido según número de equipos y reglas básicas; Paso 3 inscripción (invitación/solicitud/ambos, cupos/fechas); Paso 4 privacidad y datos publicados; Paso 5 vista previa/publicar. Desktop: formulario y resumen actualizado al lado. Móvil: un paso por pantalla con progreso y Guardar borrador fijo. “Avanzado” expande reglas menos frecuentes, sin ocultar qué valor quedó activo.

### Revisión de equipo y roster

Organizador ve identidad/snapshot del club, estado de inscripción y lista enviada. Roster muestra jugador, foto, dorsal y errores de elegibilidad; botones Aprobar, Pedir cambio, Rechazar con razón. Cambios de plantilla comparan versión vigente y propuesta lado a lado; en móvil, pestañas Actual/Nueva y diferencias resaltadas. Al aprobar se muestra número de versión y fecha efectiva.

### Diseño de movimientos

Animar solo cambios con significado: transición de estado programado→live, entrada de gol/canasta/carrera en timeline, feedback de guardado, apertura de drawer. Marcador usa cambio numérico breve sin “bouncing” constante. Respetar reduced motion. No hay escena 3D en funciones diarias: un campo táctico opcional puede explorarse después si mejora entrenamiento/visualización y supera presupuesto de rendimiento móvil.

## 40. Reglas de contenido y microcopy

- Estados usan texto claro y no solo badges: “En vivo”, “Esperando conexión”, “Actualizado hace 12 s”, “Resultado provisional”, “Oficial”, “Corregido”.
- Al pedir acciones: “Solicitar cambio de plantilla” (equipo) y “Aprobar cambio” (organizador); nunca confundir una solicitud con un cambio aplicado.
- “Seguir torneo” guarda la lista local; mostrar ayuda breve “Se guarda en este navegador. Inicia sesión para sincronizar entre dispositivos”.
- Errores describen recuperación: “No se guardó el evento. Reintentar” y no perder selección; si ya se aplicó por idempotencia, informar “Evento registrado”.
- Publicación de menores dice quién verá foto/nombre y requiere confirmación de autorización del responsable antes de habilitar; no mostrar un checkbox preseleccionado.
- Traducciones mantienen tono y longitud suficiente en botones; textos técnicos no se exponen a seguidores.

## 41. Ajustes al modelo de inscripción y notificaciones

El modo de inscripción vive en política del torneo y se puede sobrescribir por categoría. Solicitud pública requiere una cuenta identificada, pero consultar resultados y seguir localmente no. La lista de espera opera por orden de solicitud y vence una oferta antes de pasar al siguiente. No se cobra dentro del producto.

Notificaciones añadidas al catálogo: invitación de equipo recibida/aceptada/expirada; equipo reclamado por dueño; oferta de lista de espera; snapshot solicitado/aprobado; roster change request; roster bloqueado; aviso de torneo cerrado. Cada aviso lleva deep link localizado y conserva idioma preferido.
