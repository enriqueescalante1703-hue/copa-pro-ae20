# COPA PRO

Sistema internacional para descubrir y seguir torneos sin cuenta, y para que organizadores y clubes administren competencias deportivas. La aplicación nueva se desarrolla en español e inglés, con fútbol, baloncesto y béisbol como deportes iniciales.

Las pantallas anteriores eran una demo. La aplicación activa vive en rutas localizadas `/{es|en}` y usa el dominio nuevo `copa_*`; las rutas administrativas viejas redirigen a las áreas nuevas.

## Ejecutar localmente

Requisitos: Node.js 20 o superior y un proyecto Supabase.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Abre `http://localhost:3000`.

## Configurar Supabase

1. Copia la URL y la clave publicable/anon desde Supabase a `.env.local`.
2. Ejecuta en orden `supabase/migrations/202611270001_copa_v2_foundation.sql` a `supabase/migrations/202611270010_sport_aware_standings.sql` en el SQL Editor. Incluyen el dominio nuevo, operaciones auditadas, cupos, línea de béisbol, comandos seguros de partido, cambios autorizados de plantilla, consulta privada del portafolio de torneos de un club y clasificación por deporte/desempates configurados. La migración anterior de demo no es requisito ni fuente de datos.
3. Activa email/password y Google en Authentication → Providers.
4. Configura la URL del sitio y las URLs de retorno de Auth para local y producción. La ruta de retorno de Google es `/{locale}/auth/callback`.
5. Crea `.env.local` con:

```env
NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=TU-CLAVE-PUBLICABLE
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

No se necesita una service-role key en la aplicación: los permisos se aplican con sesiones de usuario, Row Level Security y funciones SQL limitadas.

## Documentos

- `PRODUCT_REWORK_PLAN.md`: visión, roles, pantallas, permisos, decisiones y alcance del producto.
- `TECHNICAL_ARCHITECTURE.md`: arquitectura que implementa el dominio nuevo, tablas, flujos y despliegue.
- `WORK_LOG.md`: estado actual, decisiones acordadas, trabajo completado y próximos bloques pendientes.
- `supabase/migrations/202611270002_match_event_corrections.sql`: correccion auditada de eventos en partidos activos, pausados y finalizados; recalculo de marcador, estadisticas, posiciones y avance del cuadro cuando corresponde.
- `supabase/migrations/202611270003_registration_capacity_invariants.sql`: valida cupos y relaciones de torneo, categoria, solicitante y equipo en la base de datos.
- `supabase/migrations/202611270004_baseball_line_score.sql`: almacena entradas estructuradas y reconstruye la línea de carreras después de anotar o corregir.
- `supabase/migrations/202611270005_basketball_final_result.sql`: impide finalizar un partido de baloncesto empatado y guía el uso de la prórroga.
- `supabase/migrations/202611270006_domain_integrity_hardening.sql`: cierra mutaciones directas de plantillas aprobadas, equipos de partidos activos, marcador y estadísticas; protege límites de capacidad.
- `supabase/migrations/202611270007_match_command_rpcs.sql`: enruta calendario y estado de partidos por RPC con validación del organizador y quita actualización directa a `copa_matches`.
- `supabase/migrations/202611270008_controlled_roster_amendments.sql`: conserva versiones inmutables de plantillas, audita enmiendas/descartes, limita RLS de históricos y fija el roster exacto de cada partido.
- `supabase/migrations/202611270009_team_tournament_portfolio.sql`: expone al dueño de un club el estado de sus participaciones, incluidas privadas, mediante un RPC limitado a su equipo.
- `supabase/migrations/202611270010_sport_aware_standings.sql`: calcula puntos de liga de fútbol, aplica el orden de desempate elegido y conserva sus métricas en la clasificación.
- `supabase/migrations/202611270001_copa_v2_foundation.sql`: esquema v2, políticas RLS, funciones transaccionales y storage privado.

## Principios de la aplicación

- El público puede explorar y seguir torneos sin registrarse; los seguimientos anónimos quedan en `localStorage`.
- Una cuenta utiliza correo y contraseña o Google. El perfil guarda nombre, apellido, país e idioma.
- Organizadores controlan inscripciones, calendarios, plantillas de cada edición y acciones en vivo.
- Los clubes guardan identidad, colores y un plantel base privado. Un organizador lo importa a un borrador de torneo; al aprobar ese roster se vuelve inmutable.
- La zona horaria se infiere del país del perfil y, cuando está disponible, de la zona horaria IP de la plataforma. No se pide ni se guarda la IP.
- No hay pagos.

## Scripts

```powershell
npm run dev
npm run build
npm run start
npm run lint
```
