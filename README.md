# Cataclima

Panel meteorológico y de alertas tempranas para **San Fernando del Valle de Catamarca, Argentina**.

Cataclima está diseñado para leer rápidamente las condiciones actuales, consultar el pronóstico extendido y visualizar tormentas cercanas al centro de la ciudad mediante una interfaz moderna, responsive y orientada a la toma de decisiones.

## Qué incluye

- Temperatura actual, sensación térmica, humedad, viento y precipitación.
- Pronóstico extendido de siete días.
- Indicador de riesgo para el centro de San Fernando del Valle.
- Mapa radar estilizado con tormentas seleccionables.
- Distancia estimada, dirección, velocidad, intensidad y tiempo de llegada de cada célula.
- Centro de alertas con recomendaciones y estado de fuentes.
- Diseño optimizado para escritorio y teléfonos.
- Sincronización visible y diferenciación entre datos en vivo y datos de demostración.

## Estado de los datos

El tiempo actual y el pronóstico se consultan desde [Open-Meteo](https://open-meteo.com/) utilizando las coordenadas de San Fernando del Valle de Catamarca.

La capa de tormentas del mapa se encuentra actualmente en **modo demostración**. Su objetivo es mostrar la experiencia de monitoreo y la lógica visual de riesgo. Para utilizarla como alerta operativa se debe conectar un proveedor de radar, descargas eléctricas o nowcasting con cobertura confiable para Catamarca.

Cataclima es una herramienta informativa y no reemplaza las indicaciones del Servicio Meteorológico Nacional, Defensa Civil ni otros organismos oficiales.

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
client/public/                  Archivos públicos del frontend
server/                         Servidor Express y procedimientos tRPC
drizzle/                        Esquema y migraciones de base de datos
architecture.md                 Decisiones de arquitectura y diseño
requirements.md                 Requisitos de producto
```

## Próximos pasos sugeridos

1. Conectar una fuente de radar o actividad eléctrica con cobertura de Catamarca.
2. Integrar alertas oficiales del SMN y mostrar su vigencia y severidad.
3. Agregar historial de tormentas y seguimiento temporal.
4. Incorporar notificaciones para umbrales de distancia, intensidad y trayectoria.
5. Añadir una pantalla de configuración para el punto de referencia y el umbral de riesgo.

## Licencia

Este proyecto todavía no define una licencia pública. Antes de permitir reutilización o distribución, agregá un archivo `LICENSE` con la licencia elegida.
