# 📜 Historial de Cambios (Changelog)

Todas las modificaciones notables realizadas en el proyecto **PassGest** se registrarán en este archivo.  
El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/) y este proyecto se adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.2.0] - 2026-11-23

### 🚀 Agregado
- **Sincronización en Tiempo Real (SSE):** Servicio nativo `syncService.js` y canal `/api/sync/stream` para que los cambios en Web o Móvil se propaguen instantáneamente a todas las sesiones activas del usuario sin recargar.
- **Desbloqueo Biométrico en Móvil:** Soporte completo en Flutter mediante `local_auth` con selector de activación en cuenta y botón de acceso rápido con Huella Dactilar / Face ID.
- **Autenticación en Dos Pasos (2FA TOTP):** Generación de código QR para Google Authenticator / Authy con verificación dinámica en inicio de sesión.
- **Auditoría de Salud de Bóveda:** Detección de contraseñas débiles y reutilizadas con cálculo de puntuación de seguridad en `/api/passwords/salud`.

---

## [1.0.0] - 2026-11-23

### 🚀 Agregado
- **Cifrado AES-256-GCM:** Integración completa de cifrado en reposo para todas las contraseñas guardadas en MongoDB con vector de inicialización único y etiqueta de autenticación (Auth Tag).
- **CRUD Completo de Contraseñas:** Endpoints para crear, listar, consultar por ID, actualizar y eliminar contraseñas (`GET`, `POST`, `PUT`, `DELETE`, `POST /generar`).
- **Autenticación en Frontend Web:** Pantallas de `Login` y `Registro` en React con protección de rutas (`RutaPrivada`) y almacenamiento de sesión mediante tokens JWT.
- **Copiar y Revelar Contraseñas:** Soporte en la interfaz Web y Móvil para copiar contraseñas al portapapeles y revelarlas/ocultarlas de forma segura.
- **Soporte Offline en App Móvil:** Caché local de contingencia en Flutter mediante `SharedPreferences` para acceder a credenciales sin conexión a red.
- **Panel de Administración Conectado:** Navegación hacia `/admin` en Flutter y auditoría con enmascaramiento seguro de credenciales.
- **Docker Compose:** Configuración lista para despliegue automatizado de MongoDB 7.0 y API Backend (`docker compose up -d`).
- **Documentación Integral:** Manual de inicio rápido (`README.md`), referencia completa de la API (`docs/api-reference.md`), protocolo de seguridad (`docs/seguridad.md`) e informe de auditoría técnica (`docs/INFORME_AUDITORIA_Y_PLAN_DE_ACCION.md`).

### 🔧 Corregido
- **Contraseñas en Texto Plano:** Eliminada la persistencia directa de contraseñas sin cifrar en la base de datos.
- **Discrepancia de Contrato de Datos:** Unificados los nombres de campos en toda la arquitectura a `{ servicio, usuario, contrasena, notas, categoria }`.
- **Credenciales Hardcodeadas:** Extraídas las credenciales de administrador de `server.js` hacia variables de entorno (`.env`).
- **Fallas de Build en Frontend:** Limpieza de dependencias del servidor en `frontend-web/package.json` y corrección del archivo `frontend-web/.env`.
- **Ruta de Administrador en Flutter:** Registro de `/admin` en el mapa de rutas de `main.dart`.
- **Pruebas de Flutter:** Corregida la prueba unitaria por defecto en `passgest_mobile/test/widget_test.dart`.

### 🛡️ Seguridad
- Implementación de `rateLimitAuth` para mitigar ataques de fuerza bruta en endpoints de login.
- Auditoría administrativa segura: los administradores no pueden ver las contraseñas en claro de los usuarios.
