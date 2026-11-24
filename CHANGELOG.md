# 📜 Historial de Cambios (Changelog)

Todas las modificaciones notables realizadas en el proyecto **PassGest** se registrarán en este archivo.  
El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/) y este proyecto se adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.4.0] - 2026-11-23 — Respaldos de Cuenta y Conectividad Multi-Red

### 🚀 Agregado

#### Backend
- **Endpoint `GET /api/passwords/respaldo/exportar`:** Genera y descarga un archivo `.json` con todas las contraseñas de la cuenta autenticada en texto claro (para uso personal). Incluye metadatos: versión de la app, fecha, correo y nombre de la cuenta.
- **Endpoint `POST /api/passwords/respaldo/importar`:** Restaura un archivo de respaldo con lógica de **merge inteligente**: si la combinación `servicio + usuario` ya existe, la actualiza; si no existe, la crea. Notifica a dispositivos en tiempo real via SSE al terminar.
- **Endpoint `GET /api/admin/usuarios/:id/respaldo`:** Permite al administrador descargar el respaldo completo descifrado de cualquier cuenta (para recuperación de emergencia o migración).

#### Frontend Web
- **Botón "📥 Descargar respaldo":** Descarga un `.json` nombrado con el correo del usuario y la fecha actual. No expone contraseñas en texto plano en la UI.
- **Botón "📤 Importar respaldo":** Abre un selector de archivo `.json`. Muestra un diálogo de confirmación con la cantidad de registros a importar. Refresca la bóveda y el widget de salud automáticamente.
- Importación de `useRef` en `Gestor.js` para manejo nativo del input de archivo.

#### Aplicación Móvil (Flutter)
- **Selector dinámico de URL del servidor** (`ApiService.cambiarUrlServidor()`): permite cambiar la URL de la API desde la pantalla de login sin necesidad de recompilar la app. La URL se persiste en `SharedPreferences`.
- **Accesos rápidos de servidor:** Chips de selección rápida para "Wi-Fi Casa (`192.168.1.80`)", "Emulador (`10.0.2.2`)" y "Localhost (PC)".
- **Inicialización automática de URL:** `ApiService.inicializarUrl()` se llama en `main()` para restaurar la URL configurada previamente al arrancar la app.
- La clase `ApiService` ahora expone `urlServidorActual` para mostrar la URL activa en la UI.

### 🔧 Corregido
- `passwordController.js`: importación de `Usuario` añadida para los endpoints de respaldo (se requería para obtener el nombre y correo del usuario).
- `api_service.dart`: La URL por defecto para Android físico actualizada de `10.0.2.2` (emulador) a `192.168.1.80` (red Wi-Fi local de casa).
- `main.dart`: Convertido de función `void main()` a `Future<void> main() async` para soportar `await ApiService.inicializarUrl()` antes de lanzar la app.

### 🛡️ Seguridad
- El administrador puede descargar respaldos de cualquier cuenta (acceso restringido a `rol: admin`).
- El endpoint de exportación usa `Content-Disposition: attachment` para forzar descarga y nunca renderizar contenido en el navegador.

---

## [1.2.0] - 2026-11-23 — Sincronización en Tiempo Real, Biometría y 2FA

### 🚀 Agregado
- **Sincronización en Tiempo Real (SSE):** Servicio nativo `syncService.js` y canal `/api/sync/stream`. Los cambios en Web o Móvil se propagan instantáneamente a todas las sesiones activas del usuario sin recargar.
- **Desbloqueo Biométrico en Móvil:** Soporte completo en Flutter mediante `local_auth` con selector de activación en cuenta y botón de acceso rápido con Huella Dactilar / Face ID.
- **Autenticación en Dos Pasos (2FA TOTP):** Generación de código QR para Google Authenticator / Authy con verificación dinámica en inicio de sesión.
- **Auditoría de Salud de Bóveda:** Detección de contraseñas débiles y reutilizadas con cálculo de puntuación de seguridad en `/api/passwords/salud`.
- **Perfil de cuenta:** Modal de perfil en Web con cambio de contraseña maestra, activación/desactivación de 2FA con QR escaneaable.
- **Rutas de auth extendidas:** `/api/auth/perfil`, `/api/auth/cambiar-contrasena`, `/api/auth/2fa/generar`, `/api/auth/2fa/activar`, `/api/auth/2fa/desactivar`.

### 🔧 Corregido
- `MainActivity.kt` migrado de `FlutterActivity` a `FlutterFragmentActivity` (requerido por `local_auth` para biometría en Android).
- `AndroidManifest.xml`: permisos `USE_BIOMETRIC` y `USE_FINGERPRINT` añadidos.

---

## [1.0.0] - 2026-11-23 — Núcleo Base Funcional

### 🚀 Agregado
- **Cifrado AES-256-GCM:** Integración completa de cifrado en reposo para todas las contraseñas guardadas en MongoDB con vector de inicialización único y etiqueta de autenticación (Auth Tag). Retrocompatible con registros heredados en texto plano.
- **CRUD Completo de Contraseñas:** Endpoints para crear, listar, consultar por ID, actualizar y eliminar contraseñas.
- **Generador de contraseñas:** Endpoint `POST /api/passwords/generar` con longitud configurable y conjunto de caracteres seguros.
- **Autenticación en Frontend Web:** Pantallas de `Login` y `Registro` en React con protección de rutas (`RutaPrivada`) y almacenamiento de sesión mediante tokens JWT.
- **Copiar y Revelar Contraseñas:** Soporte en la interfaz Web y Móvil para copiar contraseñas al portapapeles y revelarlas/ocultarlas de forma segura.
- **Soporte Offline en App Móvil:** Caché local de contingencia en Flutter mediante `SharedPreferences` para acceder a credenciales sin conexión a red.
- **Panel de Administración Conectado:** Navegación hacia `/admin` en Flutter y auditoría con enmascaramiento seguro de credenciales (`••••••••••••`).
- **Docker Compose:** Configuración lista para despliegue automatizado de MongoDB 7.0 y API Backend.
- **Documentación Integral:** `README.md`, `docs/api-reference.md`, `docs/seguridad.md`, `docs/INFORME_AUDITORIA_Y_PLAN_DE_ACCION.md`.

### 🔧 Corregido
- **Contraseñas en texto plano:** Eliminada la persistencia directa de contraseñas sin cifrar en la base de datos.
- **Discrepancia de contrato de datos:** Unificados los nombres de campos en toda la arquitectura a `{ servicio, usuario, contrasena, notas, categoria }`.
- **Credenciales hardcodeadas:** Extraídas las credenciales de administrador de `server.js` hacia variables de entorno (`.env`).
- **Fallas de build en Frontend:** Limpieza de dependencias del servidor en `frontend-web/package.json` y corrección del archivo `frontend-web/.env`.
- **Colección MongoDB incorrecta:** Homologado de `gestorContrasenas` a la base de datos real `passgest`.

### 🛡️ Seguridad
- Implementación de `rateLimitAuth` para mitigar ataques de fuerza bruta en endpoints de login.
- Auditoría administrativa segura: los administradores no pueden ver las contraseñas en claro de los usuarios desde el panel.
- Git inicializado con `.gitignore` que excluye `.env`, `node_modules/`, `build/` y archivos de respaldo.
