# Plan de Implementación: Premium Gym App

Este plan de implementación detalla el desarrollo estructurado de la aplicación móvil para el gimnasio profesional (valorada en $5,000 USD). La planificación está diseñada para ser ejecutada de manera descentralizada mediante hitos y tracks paralelos, asegurando robustez técnica en el backend y excelencia visual (Premium Theme) en el frontend.

---

## 1. Análisis de Skills y Reglas de Desarrollo

### 1.1 Evaluación de las Skills actuales
Las 7 skills existentes son sumamente completas y cubren todo el espectro funcional requerido:
*   [auth-user-management](file:///.agents/skills/auth-user-management/SKILL.md): Registro, autenticación multiusuario y JWT.
*   [navigation-ui-premium](file:///.agents/skills/navigation-ui-premium/SKILL.md): Constantes de diseño premium, Tooltips e Inputs dinámicos.
*   [realtime-event-sync](file:///.agents/skills/realtime-event-sync/SKILL.md): Arquitectura WebSocket y salas con Socket.io.
*   [routines-nutrition-cart](file:///.agents/skills/routines-nutrition-cart/SKILL.md): Base relacional con Prisma para rutinas y catálogo.
*   [push-notifications-retention](file:///.agents/skills/push-notifications-retention/SKILL.md): Recordatorios cada 5 minutos y notificaciones push.
*   [community-media-cleanup](file:///.agents/skills/community-media-cleanup/SKILL.md): Feed tipo Instagram con auto-borrado a las 48 horas.
*   [production-eas-compliance](file:///.agents/skills/production-eas-compliance/SKILL.md): Builds de producción con EAS y manejo de Cloudinary.

### 1.2 Reglas Adicionales Establecidas (Mejora de UX/Performance & Estricto Online)
1.  **Caché de Imágenes:** Se usará exclusivamente `expo-image` en el frontend en lugar del componente `Image` ordinario de React Native para acelerar la carga visual del feed de comunidad y catálogo, evitando parpadeos molestos.
2.  **Manejo Elegante de Errores (Error Boundary):** Se implementará un Error Boundary global en React Native que capture fallos de UI catastróficos y muestre una pantalla premium estilizada en Negro (`#000000`) y Dorado Espejo (`#D4AF37`) con un botón elegante para reiniciar la app.
3.  **Sin Modo Offline (Conexión Activa Obligatoria):** La app no almacenará rutinas o transacciones localmente. En caso de pérdida de red, el sistema mostrará inmediatamente un banner dorado indicando la desconexión y bloqueando las operaciones transaccionales para evitar desincronizaciones con Neon PostgreSQL.
4.  **Compilación Híbrida Android Local / iOS Cloud:** Para evitar costos y límites de la capa gratuita de EAS Build, la compilación de Android (`.apk` y `.aab`) se realizará de forma local en la PC de desarrollo con Windows mediante el Android SDK y Gradle. El servicio EAS se reservará exclusivamente para la compilación de iOS (`.ipa`).
5.  **Firma Digital Android (.jks) Local:** Se generará y configurará la firma de producción de Android en formato Keystore `.jks` utilizando el alias/usuario `verticekey` y la contraseña `verticekey` localmente en el entorno, evitando fallos de firma.
6.  **Infraestructura de Notificaciones con Firebase FCM:** Las notificaciones en Android e iOS se gestionarán a través de Firebase Cloud Messaging (FCM). Se requiere la integración local de los archivos `google-services.json` (Android) y `GoogleService-Info.plist` (iOS) en el repositorio y su configuración en `app.json`.
7.  **Compatibilidad Multiplataforma Cruzada Estricta:** Cualquier funcionalidad implementada debe ser validada tanto en Android como en iOS. El uso de APIs exclusivas de cada sistema operativo (ej. permisos nativos, almacenamiento seguro, notificaciones) debe protegerse mediante la constante `Platform.OS` de React Native para evitar que el desarrollo en una plataforma rompa la compilación o ejecución en la otra.
8.  **Iluminación de Neón en Títulos Principales:** Todos los títulos principales de la aplicación tendrán un diseño de texto de fondo difuso dorado (efecto neón con textShadow) para crear una estética visual premium y exclusiva.
9.  **Inputs Meticulosos y Limpios:** Se eliminarán los placeholders o textos predefinidos extensos dentro de los inputs. Las cajas se mantendrán limpias y vacías en su estado inicial, confiando en las etiquetas externas y tooltips para lograr un estilo sofisticado.
10. **Registro por Stepper en Administración:** El Admin creará nuevos clientes mediante un Stepper dinámico de 4 pasos obligatorios/opcionales: (1) General [Obligatorio], (2) Antropométrica [Obligatorio], (3) Rutina de Entrenamientos [Opcional], (4) Rutina de Comidas [Opcional].
11. **Soporte Multimedia de Entrenamientos:** Cada ejercicio registrado por el Admin requiere obligatoriamente una imagen de portada adaptada automáticamente a formato cuadrado (1080x1080) y un video demostrativo que puede ser configurado mediante una URL de streaming externa o subiendo un archivo de video local desde la galería.

---

## 2. Esquema de Desarrollo por Hitos (Descentralizado en Tracks)

Dividiremos cada hito en dos tracks independientes: **Track A (Backend & DB)** y **Track B (Frontend & UI/UX)**, culminando en un **Punto de Verificación Integrada (PVI)**. 

### Modelo de Asignación de Modelos de Lenguaje (LLMs) por Tarea
*   **Claude 3.5 Sonnet / Claude 3 Opus (Razonamiento Complejo y Arquitectura):** Se utilizará para modelar bases de datos, transacciones financieras Prisma, middleware de autenticación por WebSockets, algoritmos de retención (recordatorios 5 min), lógica de borrado físico en cascada y seguridad criptográfica.
*   **Gemini 3.5 Flash (High) (Velocidad y Boilerplate):** Se utilizará para generar esqueletos de Express, componentes visuales reutilizables, pantallas de formularios y maquetación de layouts, hojas de estilos CSS/StyleSheet, configuraciones iniciales de entornos y comandos CLI/EAS.

```
       [ HITO 1: Cimientos, Base de Datos & Autenticación ]
       ├── Track A: Prisma, Neon PG, Schemas de Zod, JWT y Bcrypt
       └── Track B: Configuración del Tema Premium, Inputs Filtrados y Tooltips
                                │
                                ▼
       [ HITO 2: Módulo de Rutinas y Entrenamientos ]
       ├── Track A: Endpoints de asignación y persistencia de rutinas
       └── Track B: Visualización semanal, gráficos de progreso (Chart Kit)
                                │
                                ▼
       [ HITO 3: Sockets y Panel de Eventos (Tiempo Real) ]
       ├── Track A: Servidor Socket.io, autenticación por WS y salas por rol
       └── Track B: Panel de eventos del Admin y notificaciones reactivas
                                │
                                ▼
       [ HITO 4: Comida, Tienda y Carrito de Compras ]
       ├── Track A: Transacciones de compras, control de stock y flujo de pago
       └── Track B: Carrito de compras, selector rápido Delivery/En Sitio
                                │
                                ▼
       [ HITO 5: Notificaciones Push & Comunidad Efímera ]
       ├── Track A: Cron Job de borrado en Cloudinary/DB, motor de recordatorios (5 min)
       └── Track B: Feed de fotos con crop obligatorio (1080p), notificaciones nativas
                                │
                                ▼
       [ HITO 6: Compilación EAS, Producción & Cumplimiento Legal ]
       ├── Track A: Servidor listo para producción, HTTPS, variables de entorno
       └── Track B: EAS Build (Android/iOS), compilación de TestFlight y políticas
```

---

## 3. Plan de Trabajo Detallado e Identificación de LLMs

### HITO 1: Cimientos, Base de Datos & Autenticación [COMPLETADO]
*   **Track A: Backend & DB** -> Express, Prisma migrations, Neon PG, endpoints de autenticación, JWT y Bcrypt.
*   **Track B: Frontend & UI/UX** -> PremiumTheme, Inputs autolimpiables/filtrados, Tooltips, Navigation, Error Boundary y NetworkBanner.

### HITO 2: Módulo de Rutinas y Entrenamientos
*   **Track A: Backend & DB**
    *   Ejecutar migración de Prisma agregando `imageUrl` obligatorio al modelo `Workout`. **[Claude 3.5 Sonnet / Claude 3 Opus]**
    *   Endpoints de CRUD para Entrenamientos (video URL o archivo local guardado en Cloudinary, descripción concisa, ventajas, tipo muscular e imagen de portada). **[Claude 3.5 Sonnet / Claude 3 Opus]**
    *   Lógica para crear plantillas de rutinas y asignarlas a clientes. **[Claude 3.5 Sonnet / Claude 3 Opus]**
*   **Track B: Frontend & UI/UX**
    *   Implementar el componente de título premium con brillo de neón dorado. **[Gemini 3.5 Flash (High)]**
    *   Optimizar `PremiumInput` removiendo placeholders pesados y asegurando estética vacía. **[Gemini 3.5 Flash (High)]**
    *   Pantalla de creación de Clientes por **Stepper (Paso a Paso)** en la consola de Admin: Paso 1 (General), Paso 2 (Antropométrica), Paso 3 (Rutina), Paso 4 (Comida). **[Gemini 3.5 Flash (High)]**
    *   Formularios del Admin para crear ejercicios con carga obligatoria de imagen cuadrada (1080x1080) y selección de video (URL o archivo local). **[Gemini 3.5 Flash (High)]**
    *   Pantalla de visualización de rutinas diarias/semanales para el Cliente. **[Gemini 3.5 Flash (High)]**
    *   Reproductor de video integrado en tarjetas de ejercicio (compatible nativo en Android/iOS). **[Gemini 3.5 Flash (High)]**
    *   Implementación de `react-native-chart-kit` para mostrar gráficos de avance semanal. **[Gemini 3.5 Flash (High)]**
*   **Punto de Verificación (PVI 2):** Admin crea un cliente por Stepper con datos antropométricos completos. Crea ejercicios con imagen 1080x1080 y video local/URL. El cliente inicia sesión, visualiza sus tarjetas de ejercicios, reproduce el video sin fallos y ve el gráfico de avance con tipografía y diseño neón.

### HITO 3: Sockets y Panel de Eventos (Tiempo Real)
*   **Track A: Backend & DB**
    *   Configurar servidor de Socket.io integrado con Express. **[Claude 3.5 Sonnet / Claude 3 Opus]**
    *   Implementar autenticación de sockets mediante JWT. **[Claude 3.5 Sonnet / Claude 3 Opus]**
    *   Definir salas (`room_admin`, `room_kitchen`, `room_client_[id]`). **[Claude 3.5 Sonnet / Claude 3 Opus]**
*   **Track B: Frontend & UI/UX**
    *   Integrar socket-client en React Native y manejar la desconexión/reconexión de red de manera compatible con ambos sistemas. **[Gemini 3.5 Flash (High)]**
    *   Crear panel de **Eventos** del Administrador para la recepción de compras y solicitudes. **[Gemini 3.5 Flash (High)]**
    *   Crear panel de **Cocina** para los pedidos de comida entrantes en tiempo real. **[Gemini 3.5 Flash (High)]**
*   **Punto de Verificación (PVI 3):** Simulación de evento -> Notificación reactiva y sincrónica en los paneles de cocina y administración en menos de 1 segundo en Android y iOS de forma simultánea.

### HITO 4: Comida, Tienda y Carrito de Compras
*   **Track A: Backend & DB**
    *   Lógica de transacciones para compras concurrentes resguardando consistencia de stock en Neon. **[Claude 3.5 Sonnet / Claude 3 Opus]**
    *   Lógica para descontar stock físico del inventario **únicamente** cuando el Admin apruebe la compra en el panel de Eventos. **[Claude 3.5 Sonnet / Claude 3 Opus]**
    *   Endpoints para carrito de compras unificado (comida + tienda). **[Gemini 3.5 Flash (High)]**
*   **Track B: Frontend & UI/UX**
    *   Diseño prémium del carrito y menús de comida/tienda (compras a un solo click). **[Gemini 3.5 Flash (High)]**
    *   Selector rápido Delivery / Comer en el Sitio. **[Gemini 3.5 Flash (High)]**
    *   Flujo de checkout simplificado para efectivo y validación manual del administrador. **[Gemini 3.5 Flash (High)]**
*   **Punto de Verificación (PVI 4):** Compra pendiente en efectivo -> Cocina procesa pedido -> Admin marca "Pagado" -> El inventario se descuenta en Neon en tiempo real.

### HITO 5: Notificaciones Push & Comunidad Efímera
*   **Track A: Backend & DB**
    *   Configurar notificaciones con Firebase Admin SDK / FCM en backend para el envío a través de tokens. **[Claude 3.5 Sonnet / Claude 3 Opus]**
    *   Crear motor de notificaciones push de retención (recordar al usuario cada 5 minutos tareas críticas no confirmadas). **[Claude 3.5 Sonnet / Claude 3 Opus]**
    *   Programar Cron Job en Node.js que elimine registros de comunidad y sus fotos en Cloudinary al cumplir 48 horas de vida. **[Claude 3.5 Sonnet / Claude 3 Opus]**
*   **Track B: Frontend & UI/UX**
    *   Integrar `google-services.json` y `GoogleService-Info.plist` en la raíz del proyecto Expo y enlazarlos en `app.json`. **[Gemini 3.5 Flash (High)]**
    *   Configurar permisos y listeners nativos de `expo-notifications` vinculados con Firebase Cloud Messaging (FCM) encapsulando lógica de permisos por sistema operativo. **[Claude 3.5 Sonnet / Claude 3 Opus]**
    *   Crear el feed de comunidad (estilo Instagram) utilizando `expo-image` para renderización optimizada y forzando la relación de aspecto (1080:1080 o 1080:1920) en la subida de fotos a Cloudinary. **[Gemini 3.5 Flash (High)]**
*   **Punto de Verificación (PVI 5):** Carga exitosa de credenciales de Firebase en la app -> Recepción de notificación de retención cada 5 minutos en emulador Android o dispositivo físico, manteniendo compatibilidad de recepción en iOS.

### HITO 6: Compilación EAS, Producción & Cumplimiento Legal
*   **Track A: Backend & DB**
    *   Configurar producción en backend (compresión de payloads, HTTPS, CORS seguros). **[Claude 3.5 Sonnet / Claude 3 Opus]**
*   **Track B: Frontend & UI/UX**
    *   Configurar archivo `app.json` de Expo con credenciales de EAS y configuraciones de firmas de Android. **[Gemini 3.5 Flash (High)]**
    *   Generar la firma digital Keystore local (`.jks`) con el alias/usuario `verticekey` y contraseña `verticekey` para Android. **[Claude 3.5 Sonnet / Claude 3 Opus]**
    *   Configuración del entorno del Android SDK localmente en Windows y ejecución de la compilación local (`eas build --platform android --local` o vía Gradle wrapper local) usando la firma `.jks` generada para obtener `.apk` y `.aab`. **[Claude 3.5 Sonnet / Claude 3 Opus]**
    *   Ejecutar compilación en la nube para iOS mediante EAS Build Cloud (`eas build --platform ios`) para generar el binario `.ipa`. **[Gemini 3.5 Flash (High)]**
    *   Crear e integrar pantallas de políticas de privacidad y términos para cumplir con las directrices de Apple App Store y Google Play Store. **[Claude 3.5 Sonnet / Claude 3 Opus]**
*   **Punto de Verificación (PVI 6):** Archivo `.aab` generado localmente firmado con `verticekey` y subido a Google Play Console. Archivo `.ipa` compilado en EAS Cloud y cargado a Apple TestFlight, ambos estables y sin fallas nativas.

---

## 4. Plan de Verificación General

### Pruebas Automatizadas
*   Pruebas unitarias de schemas de Zod en backend (`npm run test:schemas`).
*   Pruebas de endpoints críticos (Auth, Orders) usando Jest y Supertest.

### Pruebas Manuales
*   Verificación en tiempo real de sockets abriendo múltiples dispositivos virtuales/físicos simultáneamente.
*   Pruebas visuales del PremiumTheme en dispositivos Android y iOS de distintos tamaños de pantalla.
