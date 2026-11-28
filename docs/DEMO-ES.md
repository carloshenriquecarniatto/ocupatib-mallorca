# Guion de demostración — dos dispositivos

Objetivo: demostrar en vivo que un aviso de ocupación llega a la parada siguiente **sin recargar**, y que la app propone alternativas de transporte.

## Preparación (10 minutos antes)

1. **Opción recomendada (pública, HTTPS):** abrir `https://ocupatib.apps.carniattolabs.com` en ambos dispositivos. Permite instalar la PWA durante la demo.
2. **Opción en red local (dos instancias):** en el Mac, ejecutar `scripts/demo-two-devices.sh start` y abrir `http://192.168.0.9:3000` (emisor) y `http://192.168.0.9:3001` (receptor) en la misma red Wi-Fi.
3. Idiomas sugeridos para la demo: emisor en Español, receptor en Mallorquí (muestra el soporte multilingüe).

## Guion (5 minutos)

### 1. El problema (emisor)
- "Mateu espera en Binissalem para ir a la UIB. El vehículo llega lleno desde Inca y él no lo sabe."
- Mostrar el panel con **"Ningún aviso en las paradas anteriores"**.

### 2. El aviso anónimo (emisor)
- Seleccionar parada **Inca**, marcar **Lleno** y pulsar **Enviar aviso**.
- Señalar la confirmación y la hora local.

### 3. Tiempo real (receptor)
- Sin tocar nada, mostrar cómo el receptor en **Binissalem** muestra **Lleno · Inca · hora** en segundos.
- Comentar: WebSocket de Supabase Realtime; si cae la conexión, la lectura periódica lo cubre.

### 4. Resumen colectivo (receptor)
- Mostrar el bloque **"Lo que dicen los avisos recientes"**: 1 aviso, 100% Lleno.
- Aclarar: avisos anónimos, no personas únicas; caducan a los 15 minutos.

### 5. Decisión informada (receptor)
- Mostrar **"Próximas salidas a Palma"**: trenes T1/T2/T3 con minuto de llegada a Palma y la conexión del **metro M1 a la UIB** (si es día laborable).
- Mensaje: "En lugar de esperar al bus lleno, el tren sale en X minutos y el metro llega a la UIB a las HH:MM."

### 6. Instalación como app (opcional)
- En un móvil con HTTPS local, usar **Añadir a pantalla de inicio**.
- Explicar: PWA con página offline en los 5 idiomas.

## Preguntas frecuentes previstas

- **¿Los datos son reales?** Horarios: GTFS oficial de TIB/CTM (CC-BY 4.0). Ocupación: avisos de los propios pasajeros.
- **¿Por qué no hay metro hoy?** El M1 circula de lunes a viernes según el GTFS.
- **¿Puedo avisar dos veces?** Sí; es anónimo. La ventana de 15 minutos evita avisos viejos.
- **¿Qué falta?** GPS automático, notificaciones push y tiempos reales con retrasos.

## Cierre

- El panel se apaga con `scripts/demo-two-devices.sh stop`.
- Repositorio: `github.com/carloshenriquecarniatto/ocupatib-mallorca`.
