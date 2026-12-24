# Requisitos de Cataclima

## Objetivo
Cataclima es un panel web de alertas tempranas para San Fernando del Valle de Catamarca. Su objetivo es ayudar a leer rápidamente el estado actual del tiempo y el riesgo de tormentas cerca del centro de la ciudad.

## Alcance de esta versión
- Mostrar temperatura actual, sensación térmica, humedad, viento y estado del cielo.
- Mostrar pronóstico extendido de siete días con máximas, mínimas y probabilidad de precipitación.
- Mostrar alertas meteorológicas con severidad, vigencia, recomendación y estado.
- Mostrar un mapa radar estilizado centrado en San Fernando del Valle de Catamarca.
- Mostrar tormentas detectadas con distancia aproximada al centro, dirección, velocidad y nivel de peligrosidad.
- Resaltar si una tormenta se aproxima al centro o si el centro está dentro de un umbral de riesgo.
- Mostrar fuente y hora de última actualización para diferenciar datos actuales de información de demostración.
- Mantener una interfaz responsive y profesional para escritorio y móvil.

## Fuentes y honestidad de datos
- El tiempo actual y el pronóstico se obtienen desde Open-Meteo en el cliente cuando la red está disponible.
- Las tormentas del mapa son una capa de demostración hasta conectar un proveedor de radar/descargas eléctricas con cobertura confiable para Catamarca.
- La interfaz debe mostrar el modo de datos y no debe afirmar que una tormenta es oficial si la fuente no está conectada.

## Fuera de alcance inmediato
- Envío de SMS, WhatsApp o notificaciones push.
- Diagnóstico meteorológico oficial o reemplazo de Defensa Civil/SMN.
- Grabación de datos históricos en una base persistente.
- Cobertura de radar de alta resolución sin proveedor configurado.
