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
- El backend consulta OpenWeather One Call cuando la credencial y el endpoint están habilitados.
- Open-Meteo funciona como fallback real para condiciones, pronóstico y señales puntuales alrededor de la ciudad.
- RainViewer aporta tiles radar de precipitación para uso personal; la interfaz debe mostrar su atribución y disponibilidad.
- Las tormentas del mapa son señales estimadas a partir de puntos meteorológicos, no trayectorias oficiales de radar; la dirección y el ETA deben identificarse como estimaciones.
- Las alertas oficiales solo se muestran cuando el proveedor entrega alertas de agencias nacionales; Open-Meteo no debe presentarse como fuente de alertas oficiales.
- La interfaz debe mostrar el proveedor, el modo de datos y la hora de actualización, sin inventar marcas cuando no hay señales.

## Fuera de alcance inmediato
- Envío de SMS, WhatsApp o notificaciones push.
- Diagnóstico meteorológico oficial o reemplazo de Defensa Civil/SMN.
- Grabación de datos históricos en una base persistente.
- Cobertura de radar Doppler de alta resolución, geometría oficial de células o nowcasting garantizado para Catamarca.
