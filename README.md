# Cataclima

Panel meteorológico y de alertas tempranas para **San Fernando del Valle de Catamarca, Argentina**.

Cataclima está pensado para uso personal: muestra condiciones actuales, pronóstico extendido, señales cercanas de precipitación/tormenta y alertas oficiales disponibles, con una interfaz responsive para computadora y teléfono.

## Qué funciona

- Temperatura, sensación térmica, humedad, viento, dirección y precipitación actuales.
- Pronóstico extendido de siete días.
- Mapa centrado en Catamarca con tiles de precipitación radar reales.
- Capa de radar provista por [RainViewer](https://www.rainviewer.com/), con actualización de metadatos y proxy backend.
- Señales cercanas calculadas con puntos meteorológicos alrededor de la ciudad, incluyendo distancia, intensidad, dirección estimada, velocidad y ETA aproximada.
- Centro de alertas que muestra alertas de agencias nacionales cuando OpenWeather One Call las entrega.
- Fuente y hora de actualización visibles en la interfaz.
- Diseño oscuro, moderno y usable desde pantallas pequeñas.

## Fuentes y honestidad de datos

El backend expone `GET /api/weather/dashboard` y mantiene las credenciales fuera del navegador.

1. **OpenWeather One Call 3.0** es la fuente preferida para condiciones, pronóstico, alertas de agencias nacionales y señales puntuales cuando `OPENWEATHER_API_KEY` está habilitada para esos endpoints.
2. **Open-Meteo** funciona como fallback real para condiciones y pronóstico, y también aporta señales puntuales cuando OpenWeather no está disponible. No se generan células ficticias.
3. **RainViewer** aporta los tiles de precipitación radar. Su API pública es apta para uso personal/educativo, no tiene SLA y requiere atribución visible.
4. Las marcas de tormenta son **señales estimadas**, no polígonos oficiales de células ni seguimiento Doppler. La dirección y el ETA se calculan con el viento reportado por el punto; deben confirmarse con el radar y el SMN.
5. Las alertas oficiales solo se muestran cuando el proveedor de alertas las devuelve. Open-Meteo no se presenta como fuente de alertas oficiales.

Si OpenWeather responde con `401` o la suscripción One Call no está habilitada, Cataclima continúa mostrando datos meteorológicos reales de Open-Meteo y deja identificado el proveedor activo. Para habilitar alertas oficiales agregadas, hay que corregir o activar la suscripción de OpenWeather en la configuración protegida del proyecto.

Cataclima es informativo y no reemplaza las indicaciones del [Servicio Meteorológico Nacional](https://www.argentina.gob.ar/smn), Defensa Civil ni otros organismos oficiales.

## Configuración segura

La aplicación usa `OPENWEATHER_API_KEY` únicamente en el backend. La clave se configura mediante los secretos protegidos de Webdev y no debe escribirse en el frontend, en GitHub, en logs ni en la documentación.

El proxy interno `GET /api/weather/radar/:layer/:z/:x/:y` evita que el cliente dependa de una clave para cargar la capa radar. El endpoint acepta las capas visuales previstas, pero actualmente las sirve mediante RainViewer.

## Requisitos

- Node.js 20 o superior.
- pnpm 10.

## Instalación local

```bash
git clone https://github.com/canoluisgaston-2027/cataclima.git
cd cataclima
pnpm install
pnpm dev
```

Luego abrí `http://localhost:3000`.

Para que OpenWeather funcione en una instalación local, definí `OPENWEATHER_API_KEY` en el entorno del servidor. Si no está disponible, el fallback de Open-Meteo seguirá funcionando para condiciones, pronóstico y señales.

## Uso desde el celular como PWA

Cataclima ya incluye manifest, iconos y service worker. Para instalarla en el teléfono hace falta abrirla desde una URL HTTPS del preview o de una publicación, no desde un archivo local.

En **Android**, abrí la URL en Chrome, esperá a que cargue el panel, tocá el menú de tres puntos y elegí **Instalar aplicación** o **Agregar a pantalla principal**.

En **iPhone**, abrí la URL en Safari, tocá **Compartir**, elegí **Agregar a pantalla de inicio** y confirmá con **Agregar**. La aplicación se abrirá sin la barra normal del navegador.

El service worker cachea el shell visual para mejorar la apertura, pero las consultas meteorológicas `/api/` no se cachean: al abrir la PWA intenta obtener datos actuales nuevamente.

## Comandos disponibles

```bash
pnpm dev       # servidor de desarrollo
pnpm check     # verificación TypeScript
pnpm test      # pruebas automatizadas
pnpm build     # build de producción
pnpm start     # servidor de producción
```

## Estructura principal

```text
client/src/pages/Home.tsx       Dashboard principal
client/src/index.css            Sistema visual y responsive
server/_core/weather.ts         Adaptadores OpenWeather/Open-Meteo/RainViewer
server/_core/index.ts           Registro de rutas HTTP
client/public/manus-routes.json Rutas públicas del producto
architecture.md                 Decisiones de arquitectura y diseño
requirements.md                 Requisitos de producto
research/                       Investigación de proveedores
```

## Próximos pasos posibles

- Integrar una fuente oficial del SMN si se dispone de un endpoint o feed autorizado y estable.
- Agregar animación temporal de frames de radar.
- Incorporar historial local y umbrales personalizables.
- Añadir notificaciones personales para distancia, intensidad o alertas oficiales.
- Empaquetar la PWA como wrapper móvil si más adelante se necesita una aplicación tipo APK.

## Licencia

Este proyecto todavía no define una licencia pública. Antes de permitir reutilización o distribución, agregá un archivo `LICENSE` con la licencia elegida.
