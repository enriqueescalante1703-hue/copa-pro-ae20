# COPA PRO: estado de la reconstruccion

Fecha del corte: 27 de noviembre de 2026

## Objetivo

Rehacer COPA PRO desde la demo como una plataforma web internacional en español e inglés para organizar y seguir torneos de fútbol, baloncesto y béisbol. La demo es referencia histórica, no una base que haya que preservar. La dirección es ofrecer recorridos diarios rápidos y dejar la configuración compleja dentro de opciones avanzadas claras.

Este documento resume el corte que se va a guardar en Git. La especificación de producto sigue en `PRODUCT_REWORK_PLAN.md`; las decisiones técnicas están en `TECHNICAL_ARCHITECTURE.md`; `WORK_LOG.md` registra avances de implementación.

## Avance aproximado

**Estimación: alrededor del 40% de la primera versión funcional acordada.** Es una estimación de cobertura de producto, no una métrica automática ni una declaración de preparación para lanzamiento. Existe una base funcional considerable, pero varios recorridos aún están incompletos y este corte no se ha probado de punta a punta.

## Ya construido

- Dominio nuevo `copa_*` en Supabase con Auth, políticas RLS y media privada, separado de las tablas de la demo.
- Acceso por correo/contraseña y Google; perfil con nombre, apellido y país. La zona horaria se infiere de los datos disponibles del país y headers confiables, sin pedirla al usuario ni conservar la IP.
- Descubrimiento público, filtros iniciales por texto/deporte/orden, seguimiento anónimo en almacenamiento local y lista de torneos seguidos.
- Páginas públicas ES/EN para torneos, calendario, resultados y partidos; marcador/eventos con Realtime y actualización periódica de respaldo.
- Clubes con identidad, colores, escudo, plantilla base y fotos privadas de jugadores.
- Creación de torneos y categorías con formatos de liga, grupos, eliminatoria y grupos más playoffs; solicitudes, cupos y equipos provisionales.
- Plantillas propias de cada edición, bajo control del organizador. Las aprobadas conservan versiones; las excepciones requieren motivo y aprobación. Cada partido fija la versión de plantilla usada para que las correcciones históricas no incorporen jugadores nuevos.
- Operación y corrección auditada de eventos de fútbol, baloncesto y béisbol; marcador y estadísticas derivadas se validan de forma transaccional.
- Béisbol con anotación estructurada por entrada y corrección de línea de carreras. Baloncesto impide finalizar con empate y guía el registro de prórroga.
- Tablas públicas por grupo y estadísticas iniciales de jugadores. La clasificación ya asigna 3/1/0 en fútbol, victorias en baloncesto/béisbol y aplica el orden de desempate configurado.
- La ficha de club resume sus participaciones vinculadas, incluidos torneos privados solo para el dueño del club.
- Kit visual propio y responsive implementado en las áreas principales; habilidades locales de diseño frontend, motion y geometría 3D ya investigadas/instaladas.

## Corte actual

Este corte añade dos migraciones posteriores a la base funcional anterior:

1. `202611270009_team_tournament_portfolio.sql`: RPC acotado al dueño que permite consultar sus torneos vinculados sin abrir la lectura de torneos privados al público.
2. `202611270010_sport_aware_standings.sql`: puntos de liga por deporte y orden de desempate configurado, con métricas guardadas en `tiebreak_values`.

La tabla pública muestra la columna de puntos para fútbol. La interfaz del organizador describe el alcance actual de los criterios de desempate.

## Pendiente, en orden de prioridad

1. Completar y revisar reglas deportivas: prórroga según modalidad, tandas de penales, cierre por entradas en béisbol, validación de estadísticas y desempates con reglamentos más amplios.
2. Completar invitaciones a clubes ya existentes, reclamación de equipos provisionales, revocación/seguimiento de invitaciones y lista de espera.
3. Resolver gestión de horarios y sedes: disponibilidad, detección de conflictos, reprogramación individual y masiva, y registro visible del historial de cambios.
4. Ampliar perfiles públicos de equipo/jugador y el descubrimiento por estado, fechas y región; definir sincronización de favoritos locales al crear cuenta.
5. Terminar el repaso de privacidad, accesibilidad, errores y responsive por recorrido y por idioma; documentar respaldo, exportación y eliminación de datos.

## Migraciones y puesta en marcha

Aplicar en orden las migraciones `202611270001_copa_v2_foundation.sql` a `202611270010_sport_aware_standings.sql`. El esquema nuevo no requiere cargar el esquema de la demo. Configurar proveedores de correo/contraseña y Google, callbacks Auth, variables de entorno y Realtime siguiendo `README.md` y `TECHNICAL_ARCHITECTURE.md`.

Las migraciones 009 y 010 deben aplicarse para que el portafolio del club y las nuevas reglas de clasificación estén disponibles en la base conectada. No se ha hecho un despliegue de producción.

## Verificación de este corte

- Revisión estática de rutas, permisos RLS/RPC, migraciones y documentación.
- No se ejecutaron pruebas, build ni lint.
- El commit guarda el estado del trabajo local, pero no certifica que Supabase haya aplicado las migraciones ni que el producto esté listo para publicar.

## Al reanudar

Retomar por invitaciones a equipos existentes y su recorrido desde el organizador hasta la cuenta dueña del club. Después, abordar conflictos y reprogramación del calendario, manteniendo esta especificación y `WORK_LOG.md` actualizados.
