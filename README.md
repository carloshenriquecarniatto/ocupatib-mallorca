# OcupaTIB Mallorca 🚌⚡

Panel web colaborativo de **ocupación de autobuses y trenes de la TIB** para el corredor **Inca → Palma → UIB**. Una persona que va dentro del vehículo informa la ocupación; quien espera en una parada intermedia ve ese aviso en tiempo real y decide si espera, toma el siguiente servicio o cambia al tren para evitar perder tiempo.

> Demo piloto, sin afiliación oficial con TIB/CTM ni SFM.

## El problema

Al embarcar en paradas intermedias, el vehículo llega a menudo **completo** desde las paradas iniciales. El viajero espera sin información y pierde clases o citas. OcupaTIB convierte la experiencia de los pasajeros en un aviso útil para los siguientes.

## Cómo funciona

1. **Aviso anónimo de un toque**: en tu parada eliges *Hay asientos*, *Casi lleno* o *Lleno*. El aviso se guarda en Supabase (Postgres) y **dura 15 minutos**.
2. **Consulta en tiempo real**: quien espera en una parada posterior ve el aviso más reciente de las paradas anteriores, con hora local, sin recargar la página (Supabase Realtime por WebSocket).
3. **Resumen por nivel**: cuántos avisos recientes dicen *Lleno*, *Casi lleno* o *Hay asientos*, con porcentajes. Cada aviso es anónimo: no equivale a personas únicas.
4. **Próximas salidas oficiales**: horarios programados de tren **T1/T2/T3** hacia Palma extraídos del [GTFS oficial de TIB/CTM](https://www.tib.org/en/sobre-ctm/portal-de-transparencia/dades-obertes) (licencia CC-BY 4.0), con la **conexión del metro M1 hasta la UIB**.
5. **PWA instalable** en cinco idiomas: Português, English, Español, Català y Mallorquí.

## Demo con dos personas (mis red)

```sh
scripts/demo-two-devices.sh start   # dos servidores en la LAN
# Emisor:   http://192.168.0.9:3000
# Receptor: http://192.168.0.9:3001
scripts/demo-two-devices.sh stop    # detener ambos
```

Guion completo para presentar: [`docs/DEMO-ES.md`](docs/DEMO-ES.md).

## Demo pública (permanente)

**https://ocupatib.apps.carniattolabs.com** — producción en el Docker del NAS (stack `ocupatib-mallorca`), expuesta por Pangolin de Carniatto Labs: site-resource `OcupaTIB Demo` (sitio NAS, destino `192.168.0.188:8300`), **sin SSO, sin contraseña ni whitelist — acceso público anónimo**, igual que el Wiki. HTTPS válido: el navegador permite instalar la PWA.

Para publicar una versión nueva: push en `main` y recrear el contenedor (el contenedor clona el repositorio al arrancar):

```sh
docker compose -p ocupatib-mallorca up -d --force-recreate
```

Túnel efímero alternativo (`*.trycloudflare.com`, caduca al detener el proceso):

```sh
cloudflared tunnel --url http://192.168.0.9:3000 --no-autoupdate
```

## Ejecutar en desarrollo

```sh
npm install
cp .env.example .env.local   # NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
npm run dev
```

Aplica la migración en tu proyecto Supabase:

```sh
psql "$DATABASE_URL" -f supabase/migrations/20261128000000_create_reports.sql
```

La migración crea la tabla `reports` con **RLS habilitada**: el rol `anon` solo puede leer e insertar `stop_index` y `level`; el identificador, la parada y la hora los genera el servidor.

## Limitaciones honestas

- Los horarios son **programados**: no incluyen retrasos ni tráfico en tiempo real.
- El metro **M1 circula de lunes a viernes** según el GTFS; en fin de semana la conexión a la UIB no aparece.
- Los avisos son anónimos: un mismo dispositivo puede avisar varias veces.
- Sin GPS automático ni notificaciones push (pendiente).
- No hay afiliación con TIB/CTM ni SFM; datos de horarios con atribución obligatoria.

## Arquitectura

Ver [`docs/ARQUITECTURA-ES.md`](docs/ARQUITECTURA-ES.md).

## Licencia de datos

Horarios: © Consorci de Transports de Mallorca (TIB/CTM), [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es). El resto del código: MIT.
