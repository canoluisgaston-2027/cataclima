# Investigación de proveedores meteorológicos

Fecha de consulta: 2026-12-26

## Recomendación

La arquitectura recomendada para Cataclima es combinar el Servicio Meteorológico Nacional (SMN) como fuente oficial argentina de alertas con OpenWeather como proveedor técnico de condiciones, pronóstico, alertas agregadas y capas de radar/precipitación/relámpagos. Ningún proveedor sustituye por sí solo la autoridad del SMN ni entrega automáticamente una trayectoria exacta de cada célula convectiva sobre la capital.

## OpenWeather

One Call 3.0 documenta condiciones actuales, pronóstico minuto a minuto, pronóstico horario de 48 horas, diario de 8 días y alertas meteorológicas de agencias nacionales. La lista de fuentes incluye al National Weather Service of Argentina. La documentación indica que One Call 3.0 se ofrece mediante una suscripción específica con un nivel inicial de 1.000 llamadas diarias.

Weather Maps 3.0 documenta capas de temperatura, humedad, precipitación, precipitación convectiva, viento, nubes, radar y overlays de ciclones y relámpagos. El acceso a capas, overlays, límites y condiciones comerciales depende de la suscripción correspondiente. La integración usa MapLibre y ofrece ejemplos para React.

Fuentes:
- https://openweathermap.org/api/one-call-3
- https://openweathermap.org/api/maps_30

## Tomorrow.io

La documentación de Tomorrow.io ofrece Timeline, mapas, alertas por umbral/geocerca, eventos, relámpagos y notificaciones. Es una alternativa fuerte para un producto de alertas operativas, pero requiere validar cobertura y condiciones del plan para Catamarca antes de adoptarla como fuente principal.

Fuente:
- https://docs.tomorrow.io/

## WeatherAPI.com

WeatherAPI documenta tiempo actual, pronóstico, alertas gubernamentales y mapas. Sin embargo, su radar y sus capas de satélite/relámpagos tienen cobertura y planes restringidos; la documentación indica radar para EE. UU. y Europa en planes Pro+, por lo que no es la primera elección para radar de tormentas sobre Catamarca.

Fuente:
- https://www.weatherapi.com/docs/

## Servicio Meteorológico Nacional

El sitio oficial del SMN ofrece Sistema de Alerta Temprana, datos de la ciudad, pronóstico, radar, satélite y datos abiertos. Debe tratarse como la referencia oficial para alertas argentinas. La existencia de una página pública no implica que haya una API pública estable y documentada para todos los productos; cualquier integración no oficial debe validarse y no presentarse como contrato garantizado.

Fuente:
- https://www.argentina.gob.ar/smn
- https://www.smn.gob.ar/alertas
- https://www.smn.gob.ar/radar

## Decisión de implementación

Cataclima integra una clave privada `OPENWEATHER_API_KEY` solo en el backend. El frontend no recibe la clave. El backend expone `/api/weather/dashboard` para condiciones, pronóstico, alertas y señales convectivas por puntos alrededor de la ciudad, y `/api/weather/radar/:layer/:z/:x/:y.png` como proxy de tiles para evitar exponer la clave.

Las señales convectivas se calculan con observaciones/modelos puntuales alrededor de la ciudad. Su dirección se marca como estimación basada en el viento del punto, no como trayectoria radar oficial. Si no hay una señal compatible, la interfaz debe mostrar que no hay tormentas detectadas y no inventar células.
