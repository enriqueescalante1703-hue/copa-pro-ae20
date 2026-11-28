# COPA PRO — arquitectura técnica

Estado: reconstrucción funcional en curso. La demo anterior no es la fuente del dominio, los flujos ni la interfaz. El código nuevo usa rutas localizadas, tablas `copa_*` y reglas propias. No se consulta ni se reutiliza el esquema anterior. En una base que ya contiene la demo, sus tablas quedan intactas para evitar un borrado destructivo; en un proyecto Supabase nuevo, solo hace falta aplicar la migración `copa_*`.

## Plataforma

- Next.js 16 App Router, React 19 y TypeScript.
- Supabase Auth, Postgres, Row Level Security, RPC transaccionales, Storage y Realtime.
- Español e inglés mediante rutas `/{locale}` (`es`, `en`) y diccionarios compartidos.
- Seguimiento anónimo en `localStorage`; una cuenta puede sincronizar después sin identificar seguidores anónimos por IP.
- Responsive desde móvil. Los estados y componentes visuales viven en tokens y clases del kit `public.css`; las operaciones frecuentes se muestran directamente y la configuración infrecuente se agrupa en “Opciones avanzadas”.

## Dominios de datos

| Dominio | Tablas principales | Regla de propiedad |
| --- | --- | --- |
| Cuenta | `copa_profiles` | Cada persona administra su perfil y país. No se guarda IP. |
| Club | `copa_teams`, `copa_team_memberships`, `copa_team_players` | El club controla su identidad, colores y plantel base privado. |
| Torneo | `copa_tournaments`, `copa_categories`, `copa_stages` | Solo el organizador controla ajustes, publicación y competencia. |
| Inscripción | `copa_entries`, `copa_entry_requests`, `copa_entry_claims` | El organizador acepta equipos y resuelve solicitudes o vínculos provisionales. |
| Plantilla de edición | `copa_roster_versions`, `copa_roster_players`, `copa_roster_amendments` | Cada edición conserva snapshots inmutables. Un cambio excepcional crea una versión desde la anterior, exige motivo y aprobación del organizador; cada partido fija la plantilla exacta de ambos equipos al iniciar. RLS expone solo la versión vigente y las versiones fijadas en partidos públicos, con privacidad de roster y fotos aplicada en base de datos. |
| Partido y directo | `copa_matches`, `copa_match_events`, `copa_match_event_corrections` | El organizador opera el marcador y corrige eventos en vivo, pausados o finalizados mediante revisiones append-only; los efectos derivados (marcador, estadisticas, posiciones y cuadro) se recalculan dentro de la transaccion. El publico ve solo competencias publicadas y acciones permitidas por privacidad. |
| Resultados | `copa_team_standings`, `copa_player_statistics` | Se derivan de partidos/eventos. RLS limita datos públicos según ajustes de torneo. |
| Seguimiento y media | `copa_follows`, `copa_media_assets`, bucket privado `copa-media` | Los seguidores sin cuenta permanecen en el dispositivo. Fotos públicas requieren permiso explícito del torneo. |

Los contratos exactos, checks y funciones están definidos en las migraciones `202611270001_copa_v2_foundation.sql` a `202611270010_sport_aware_standings.sql`, aplicadas en orden. Son aditivas respecto a la demo. Todas las lecturas/escrituras de usuario deben pasar por Supabase Auth y RLS; no introducir una service-role key en cliente ni en rutas normales.

En béisbol, `copa_match_events.inning_number` es obligatorio y estructurado. `sport_state.baseball.line_score` se deriva del historial vigente: conserva entradas sin carreras, cuenta varias carreras en un jonrón y se reconstruye al corregir eventos. El mismo estado conserva la entrada y el equipo al bate para retomar la mitad correcta después de una recarga. El resumen por entradas queda visible aunque el torneo oculte las acciones individuales de jugadores.

En baloncesto, un resultado empatado no puede pasar a `finished`; el organizador mantiene o reanuda el partido y registra la prórroga antes de cerrarlo.

Las sesiones autenticadas no escriben directamente en `copa_matches`: calendario, estado y snapshots de plantilla pasan por RPCs y triggers con permisos de organizador. Marcadores, cronologías, tablas y estadísticas se escriben mediante funciones transaccionales; las tablas derivadas y los diarios de eventos no tienen escritura directa desde PostgREST.

## Roles y permisos

| Acción | Público sin cuenta | Dueño de club | Organizador |
| --- | --- | --- | --- |
| Explorar torneo publicado | Leer y seguir localmente | Igual | Igual |
| Solicitar plaza | Iniciar sesión | Solicitar con un club de ese deporte | Revisar/aceptar/espera/rechazar |
| Editar club | No | Identidad, colores y plantel base | Solo si administra su propio club |
| Plantilla de una edición | Leer si es pública | No puede mutar el snapshot | Crear, importar y ajustar hasta aprobar; después bloqueada |
| Partido | Ver marcador público en vivo | Igual | Programar, iniciar, pausar, anotar y finalizar |
| Estadísticas | Leer según privacidad | Leer si son públicas | Administrar desde eventos del torneo |

`copa_save_roster`, `copa_save_team_roster`, `copa_import_team_roster`, `copa_claim_team_entry`, `copa_review_entry_request`, `copa_start_roster_amendment`, `copa_approve_roster_version`, `copa_record_match_event`, `copa_correct_match_event` y `copa_finish_match` encapsulan cambios que deben ser transaccionales o validar rol en la base.

## Flujos de aplicación

### Anónimo

`Inicio → Explorar/filtrar → detalle del torneo → seguir → lista local → marcadores y posiciones`.

### Cuenta y club

`Registro correo/contraseña o Google → nombre/apellido/país → Mis equipos → identidad/colores → plantel base privado → fotos individuales`.

### Competencia

`Crear torneo guiado → deporte/modalidad/categoría/formato → inscripción y privacidad → borrador → aceptar/vincular equipos → importar o construir plantillas → aprobar/bloquear → publicar → calendario → operación en vivo → cierre/estadísticas`.

La cuenta no es requisito para seguir ni ver torneos públicos. Publicar plantillas y publicar fotos son permisos separados; ambos parten apagados.

## Contratos por deporte

Las posiciones de fútbol usan 3 puntos por victoria y 1 por empate. Baloncesto y béisbol priorizan victorias. Después se aplica, en el orden guardado en `rules.advanced.tie_breakers`, enfrentamiento directo entre equipos empatados en puntos, diferencia, anotación y juego limpio (tarjetas amarilla/roja de fútbol). `tiebreak_values` conserva las métricas usadas para auditar la tabla; el recálculo corre al cerrar un partido, reconstruir resultados corregidos y recalcular posiciones.

| Deporte | Modalidades iniciales | Eventos vivos y estadísticas base |
| --- | --- | --- |
| Fútbol | 11, 7, sala | Goles, penal, autogol, amarilla/roja, asistencia, atajada, tiro, falta, cambio. |
| Baloncesto | 5x5, 3x3 | Tiro libre, doble, triple, rebote, asistencia, robo, bloqueo, pérdida, falta, tiempo fuera. |
| Béisbol | Béisbol | Carrera, jonrón, hit, RBI, base por bolas, ponche, error, base robada; periodo = entrada. |

Los eventos se mandan a RPC con el `roster_player_id` aprobado, lado del equipo, periodo/reloj y payload; la base valida pertenencia al roster del partido y actualiza el marcador y estadísticas. No se debe guardar PII adicional de menores: nombre y foto opcional, con exposición pública apagada inicialmente.

## Zona horaria

El país obligatorio se guarda en `copa_profiles.country_code`. Al registrar acciones se infiere la zona desde el header de plataforma `x-vercel-ip-timezone` si existe; el país proporciona respaldo. Se almacena el identificador IANA inferido en el perfil o torneo para dar significado estable a horarios ya publicados. No se muestra una pregunta de zona horaria y no se conserva la IP. En desarrollo local, donde no hay header de IP, aplica un respaldo por país.

## Rutas actuales

- Público: `/{es|en}`, `/{locale}/portal`, `/{locale}/portal/resultados`, `/{locale}/portal/calendario`, `/{locale}/following`, `/{locale}/torneos/[slug]` y `/{locale}/tournaments/[slug]`, con detalle de partido y cronologia en vivo en sus rutas hijas.
- Acceso: `/{locale}/registro`, `/{locale}/login`, recuperación, callback OAuth y selección de país.
- Organizador: `/{locale}/admin`, `/admin/torneos`, `/admin/torneos/nuevo`, `/admin/torneos/[id]`, `/partidos`, `/partidos/[matchId]`.
- Club: `/admin/equipos`, `/admin/equipos/nuevo`, `/admin/equipos/[id]`.
- Reclamación: `/{locale}/vincular/[token]` usa token de un solo uso; la base conserva solo su hash.
- Las rutas viejas de jugador, avatar, uniforme y ajustes redirigen a las áreas nuevas. No se mantienen pantallas demo paralelas.

## Media y privacidad

- Bucket privado `copa-media`, MIME JPG/PNG/WebP, máximo 5 MiB.
- El path comienza con el UUID dueño. El backend valida propietario/organizador/visibilidad; nunca confiar en el nombre del archivo o en IDs enviados por el cliente.
- Fotos de una plantilla solo se exponen con `rosters_public = true` y `roster_photos_public = true`, torneo público publicado y roster aprobado.
- El roster base no es público. Una plantilla de torneo es una instantánea; cambios posteriores del club no la modifican.

## Portafolio del club

La ficha de un equipo consulta sus participaciones con `copa_list_team_tournaments(team_id)`. La función `SECURITY DEFINER` exige que el usuario autenticado sea dueño del equipo y devuelve solo una proyección resumida: torneo, categoría, visibilidad, estado de participación y plantilla. Así el club puede confirmar vínculos a ediciones privadas sin habilitar lectura directa de torneos privados, jugadores o plantillas.

## Despliegue/configuración

1. Instalar dependencias y copiar `.env.example` a `.env.local`.
2. Aplicar migraciones SQL en orden de nombre desde `202611270001_copa_v2_foundation.sql` hasta `202611270010_sport_aware_standings.sql`.
3. Activar email/password y Google OAuth, añadir callbacks local/producción y configurar `NEXT_PUBLIC_APP_URL`.
4. Habilitar Realtime para `copa_matches`; si no está disponible, las páginas se pueden actualizar desde servidor, pero la suscripción directa no tendrá el mismo nivel de inmediatez.
5. Desplegar Next en Vercel para recibir `x-vercel-ip-timezone` y país. En otros hosts, adaptar la lectura a headers confiables del proxy configurado; nunca aceptar un `X-Forwarded-For` arbitrario del cliente.

## Límite funcional actual

La base nueva contiene descubrimiento real, cuentas, administracion de club/plantilla y escudos, privacidad, inscripcion, publicacion y control en vivo. La programacion soporta liga, grupos y eliminacion directa; los ganadores avanzan en cuadros con byes. El flujo de grupos mas playoffs permite sembrar dos grupos de dos clasificados al terminar la fase. Las correcciones de eventos en vivo, pausados y finalizados son transaccionales: guardan motivo y relacion con el reemplazo, y recalculan marcador, estadisticas, posiciones y avance del cuadro sin modificar el evento original. La vista publica presenta marcadores en vivo, cronologia de eventos cuando las plantillas son publicas, tablas por grupo y lideres estadisticos segun privacidad; el marcador por entradas de beisbol puede seguir visible con las jugadas privadas. Cupos y plantillas aprobadas se validan en la base de datos, y baloncesto no admite un resultado final empatado. Siguen pendientes criterios completos de desempate, siembra flexible para mas de dos grupos, reglas deportivas profundas por deporte y una revision integral de cada flujo de `PRODUCT_REWORK_PLAN.md`. No declarar lista la v1 hasta cerrar esos limites.
