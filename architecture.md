# Arquitectura y diseño de Cataclima

## Arquitectura
- Frontend React + TypeScript servido por Vite/Express del template web-db-user.
- Vista principal en `client/src/pages/Home.tsx`.
- El frontend consulta `/api/weather/dashboard`; las claves y la lógica de proveedores permanecen en `server/_core/weather.ts`.
- OpenWeather One Call es la fuente preferida para condiciones, pronóstico y alertas; Open-Meteo es fallback real para condiciones, pronóstico y señales puntuales.
- El proxy `/api/weather/radar/:layer/:z/:x/:y` consulta metadatos y tiles de RainViewer, con caché de cinco minutos y sin clave en el navegador.
- La capa de tormentas se calcula desde puntos meteorológicos alrededor del centro y se visualiza como señal estimada en CSS; no se presenta como una geometría oficial de radar.
- `/manus-routes.json` declara las vistas públicas del producto.

## Dirección visual

### Design Movement
Centro de operaciones meteorológicas nocturno: instrumentación aeronáutica, radar y cartografía editorial contemporánea.

### Core Principles
1. Lectura en menos de diez segundos: el riesgo y las condiciones actuales dominan la primera pantalla.
2. Evidencia antes que decoración: cada dato importante lleva fuente, hora o modo.
3. Contraste semántico: cian para información, ámbar para atención, coral para peligro.
4. Profundidad contenida: paneles oscuros, halos y líneas de radar sin convertirlo en una pantalla saturada.

### Color Philosophy
La base azul tinta sugiere cielo nocturno y permite que el cian sea una firma de datos activos. El ámbar funciona como advertencia visible sin parecer alarma constante; el coral queda reservado a riesgo alto. El blanco cálido evita el aspecto clínico de un dashboard genérico.

### Layout Paradigm
Una columna lateral compacta de marca y contexto sostiene una superficie principal asimétrica: una franja de estado, un bloque protagonista de riesgo/mapa y módulos de pronóstico y alertas que se alternan para crear ritmo vertical.

### Signature Elements
- Anillos de radar concéntricos con pulso lento alrededor del centro de la ciudad.
- Etiqueta de modo de datos con punto luminoso y hora de sincronización.
- Chips de peligro numerados con línea de trayectoria hacia el centro.

### Interaction Philosophy
El usuario puede cambiar el foco de tormenta en el mapa y filtrar el pronóstico entre temperatura y precipitación sin perder el contexto. Los botones son directos y el lenguaje evita tecnicismos innecesarios.

### Animation
Animaciones cortas y discretas: pulso de radar de 3.5 s, entrada escalonada de tarjetas, shimmer solo durante carga y transición de 180 ms en hover. Nunca animar el color de peligro de forma que parezca una medición en tiempo real.

### Typography System
Inter o una sans geométrica del sistema para interfaz, con números en peso 700/800 y tracking ligeramente negativo. Etiquetas técnicas en 10–11 px, mayúsculas y tracking amplio. Títulos de 28–42 px según viewport.

### Brand Essence
Una consola local que convierte el clima en decisiones claras para Catamarca. Personalidad: atenta, precisa, serena.

### Brand Voice
- Headline: “El cielo cambia. Vos lo ves venir.”
- Microcopy: “Datos claros para decidir antes.”

### Wordmark & Logo
Un wordmark compacto `cataclima` acompañado de un símbolo circular: un punto central y dos órbitas que combinan radar y ojo.

### Signature Brand Color
`#6DE3E2`, cian de radar que representa observación local y datos activos.
