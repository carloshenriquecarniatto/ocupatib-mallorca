# Arquitectura — OcupaTIB Mallorca

Resumen técnico para revisión. Stack: **Next.js 16 (App Router, React 19, TypeScript)** + **Supabase Cloud** (Postgres + Realtime) + datos de horarios **GTFS oficiales de TIB/CTM**.

## Componentes

```
Navegador (PWA, 5 idiomas)
│  app/page.tsx ............ panel: selección de parada, envío y aviso más reciente
│  app/report-summary.tsx .. resumen por nivel (recuento + porcentaje)
│  app/travel-options.tsx .. próximas salidas programadas y conexión M1 a la UIB
│  lib/reports.ts .......... cliente supabase-js: leer, insertar, suscribirse
│  lib/timetable.ts/.json .. horarios filtrados del GTFS (sin llamadas de red)
│  public/sw.js ............ service worker: solo la página de entrada offline
▼
Supabase Cloud (proyecto cgwspkjilgvibouuptwp)
│  public.reports .......... tabla de avisos con RLS
│  supabase_realtime ....... publicación WebSocket de INSERT
▼
scripts/build-timetable.mjs  GTFS TIB/CTM → lib/timetable.json (compilación)
```

## Modelo de datos

`public.reports`: `id uuid` (servidor), `stop_index smallint` (0–3, check), `level text` (`available|busy|full`, check), `created_at timestamptz` (servidor). Índice `(created_at desc, id desc)` para la lectura "más reciente primero".

**Seguridad**: RLS habilitada; `anon` tiene `select` completo e `insert` restringido a `(stop_index, level)`; sin campos de identificación personal. Política `supabase_realtime` publica los INSERT para suscriptores `anon`.

**Ventana de validez**: el cliente considera un aviso válido durante **15 minutos** y filtra avisos de paradas *estrictamente anteriores* a la seleccionada. La expiración se recalcula con temporizador, sin depender del reloj del servidor.

## Tiempo real

`lib/reports.ts` se suscribe a `postgres_changes` (`INSERT` en `public.reports`) y, al reconectar (`SUBSCRIBED`), relee todos los avisos para cubrir huecos. Fallback: lectura periódica cada 30 s más eventos `online/offline/focus`. Si la suscripción falla al iniciar, el panel sigue funcionando con la lectura periódica.

## Horarios oficiales

`scripts/build-timetable.mjs` descarga el GTFS de TIB/CTM, aplica un parser CSV con comillas correctas y deja solo:

- trenes **T1/T2/T3**: Inca (1014), Binissalem (1012), Consell (1011) → Palma (1023);
- metro **M1**: Palma (1023) → UIB (1031);
- buses 301/302/304 desde las paradas de Inca hacia la Intermodal (984).

`lib/timetable.json` agrupa servicios por patrón semanal idéntico (`services`) con excepciones por fecha (`calendar_dates`), más `serviceOf` (id de servicio → grupo). `lib/timetable.ts` calcula, en `Europe/Madrid`, las próximas salidas con horizonte de 3 horas y empareja tren→metro con 3 minutos de transbordo mínimo. **Regla de honestidad**: si el día no tiene servicio (p. ej. M1 en fin de semana), no se inventa ninguna salida.

## PWA y accesibilidad

- `app/manifest.ts`: manifest standalone con iconos 192/512 (incluido *maskable*).
- `app/pwa-registration.tsx`: registra el service worker solo en contexto seguro.
- `public/sw.js`: **no cachea** respuestas; solo ofrece una página offline multilingüe para la ruta `/` cuando no hay red. Los avisos nunca se sirven desde caché.
- Selector de idioma persistido en `localStorage`, `document.lang` actualizado, textos de accesibilidad en los cinco idiomas.

## QA

- `qa/browser.cjs` + `qa/local-stack.sh`: prueba local con Postgres/PostgREST desechables (sin datos en la nube).
- `qa/smoke-live.cjs`: prueba de humo contra el build publicado (idiomas, resumen, salidas, manifest, envío real, layout 390 px). 13/13 en la última ejecución; evidencia en `qa/evidence.md`.

## Decisiones abiertas

- Duplicados del mismo navegador no se bloquean aún (avisos anónimos); candidata: id de dispositivo en `localStorage` con verificación en la inserción.
- Tiempos reales (retrasos): el feed no publica GTFS-Realtime estable; alternativa: canal propio de avisos de incidencia.
