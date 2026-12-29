# 📜 Historial de Cambios (Changelog)

Todas las modificaciones notables realizadas en el proyecto **PassGest** se registrarán en este archivo.  
El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/) y este proyecto se adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.5.3] - 2026-12-16 — Diseño 100% Responsivo, Ventana Redimensionable y Conexión Dual

### 🚀 Agregado
- **Interfaz Responsiva y Redimensionable (`home_screen.dart`, `login_screen.dart`, `registro_screen.dart`, `formulario_agregar.dart`, `admin_panel_screen.dart`):**
  - AppBar adaptable: en pantallas angostas (`< 560px`) agrupa acciones secundarias en un menú `⋮` para evitar encimamientos de íconos.
  - Bóveda con grilla dinámica de **1, 2 o 3 columnas** según el ancho de la ventana (`< 700px`, `700-1039px`, `>= 1040px`) y formularios centrados con ancho máximo controlado.
  - Tamaño mínimo de ventana en Windows (`360x540` en `win32_window.cpp`) para redimensionamiento fluido.
- **Configuración Dual PC / Móvil (`api_service.dart`):**
  - Preferencias independientes (`servidor_url_android` vs `servidor_url_desktop`) + chip **`Auto (PC / Wi-Fi)`** y sugerencia inteligente si se prueba `localhost` sin cable ADB en Android.

---

## [1.5.2] - 2026-12-16 — Auto-Descubrimiento de Servidor en Red Local Wi-Fi

### 🚀 Agregado
- **Auto-descubrimiento LAN en App Móvil (`api_service.dart`, `lan_discovery_io.dart`, `lan_discovery_stub.dart`):** Si la IP Wi-Fi de la PC cambia por DHCP (ej. `.127` → `.230`), al fallar el login local la app escanea automáticamente la subred `/24` buscando `/api/health`, actualiza la URL y reintenta iniciar sesión sin intervención manual.
- **Botón "Buscar en Wi-Fi" en Login (`login_screen.dart`):** Permite localizar el servidor en la red local con un toque e incluye acceso rápido actualizado a `192.168.1.230`.
- **Impresión automática de IPs Wi-Fi en Backend (`server.js`):** Al iniciar el servidor muestra las URLs exactas de red local para dispositivos móviles.

---

## [1.5.1] - 2026-12-09 — Reparación de Inicio de Sesión Móvil (Android)

### 🔧 Corregido
- **Tráfico HTTP en Android (`AndroidManifest.xml`):** Agregado `android:usesCleartextTraffic="true"` en `<application>`; sin este atributo Android 9+ bloqueaba las peticiones HTTP hacia el servidor local o emulador.
- **IP local Wi-Fi y normalización de URL (`api_service.dart`):** Actualizada la IP por defecto de Android de `192.168.1.80` a `192.168.1.127`, normalización automática (`http://` y `/api`), restauración de `_usuario` al arrancar (soporte completo de desbloqueo biométrico), respaldo en `SharedPreferences` ante errores de Keystore y decodificación segura de JSON.
- **Diagnóstico en Login Móvil (`login_screen.dart`):** Agregado chip visible con la URL activa del servidor, acceso rápido `Localhost / USB ADB` y botón **Probar conexión** contra `/api/health`.
- **Extensión (`popup.html`, `manifest.json`):** Actualizada referencia de IP Wi-Fi local a `192.168.1.127`.

---

## [1.5.0] - 2026-12-01 — Extensión, Monitor HIBP, Íconos Multiplataforma y CI/CD

### 🚀 Agregado
- **Extensión de Navegador (Manifest V3 - `extension-navegador/`):** Autocompletado automático en formularios web, menú de cuentas por dominio, generador integrado, captura de nuevas credenciales y soporte para URLs remotas (`https://*/*`).
- **Monitor de Filtraciones Públicas (HIBP k-Anonymity):** `breachService.js` y rutas `GET /api/passwords/filtraciones` + `POST /api/passwords/verificar-filtracion` integrados tanto en Web como en la App Flutter.
- **Íconos Multiplataforma (.ico y PNG):** Generación de íconos oficiales PassGest mediante `flutter_launcher_icons` e `.ico` multiresolución para Windows (`app_icon.ico`), Web (`favicon.ico`, `Icon-192.png`, `Icon-512.png`) y Android (`mipmap-*/launcher_icon.png`).
- **Pipeline CI/CD y Pruebas Automatizadas:** Pruebas unitarias en Backend (`backend/tests/security.test.js`), plantilla `backend/.env.example` y workflow `.github/workflows/ci.yml`.

### 🔧 Corregido
- **Compatibilidad Flutter Web (`api_service.dart`):** Reemplazo de `dart:io` (`Platform.isAndroid`) por `kIsWeb` + `defaultTargetPlatform` para compilación web limpia.
- **0 advertencias en `flutter analyze`:** Corrección de `use_build_context_synchronously` y uso de `initialValue` en `DropdownButtonFormField`.
- **Respaldo en UI Web (`Gestor.js`):** Botones de exportar e importar respaldo JSON conectados dentro del modal de cuenta.
- **Lectura de credenciales en extensión:** Soporte para `{ datos: [...] }` devuelto por `/api/passwords`.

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
