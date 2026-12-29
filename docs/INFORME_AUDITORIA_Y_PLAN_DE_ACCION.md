# 📋 INFORME DE AUDITORÍA, RESOLUCIÓN TÉCNICA Y HOJA DE RUTA DE ESCALABILIDAD
**Proyecto:** PassGest (Gestor de Contraseñas Multiplataforma)  
**Fecha de Actualización:** 16 de Diciembre de 2026  
**Auditor & Desarrollador:** Agente Antigravity / Google DeepMind Team  
**Versión del Documento:** 4.2.0  
**Estado General:** ✅ ECOSISTEMA COMPLETO — Backend + Web + Móvil/PC/Android + Extensión + HIBP + CI/CD

---

## 📑 Tabla de Contenidos
1. [¿Qué hace PassGest ahora mismo?](#1-qué-hace-passgest-ahora-mismo)
2. [Arquitectura General del Sistema](#2-arquitectura-general-del-sistema)
3. [Matriz de Estado: Antes vs. Ahora](#3-matriz-de-estado-antes-vs-ahora)
4. [Detalle de Implementación por Componente](#4-detalle-de-implementación-por-componente)
   - [4.1 Backend (Node.js / Express / MongoDB)](#41-backend-nodejs--express--mongodb)
   - [4.2 Frontend Web (React 18)](#42-frontend-web-react-18)
   - [4.3 Aplicación Móvil (Flutter 3.x — Android)](#43-aplicación-móvil-flutter-3x--android)
   - [4.4 DevOps y Control de Versiones](#44-devops-y-control-de-versiones)
5. [Alineación con MongoDB (Datos Reales en Compass)](#5-alineación-con-mongodb-datos-reales-en-compass)
6. [Conectividad: Red Local vs. Internet](#6-conectividad-red-local-vs-internet)
7. [Hoja de Ruta de Escalabilidad: Próximos Pasos](#7-hoja-de-ruta-de-escalabilidad-próximos-pasos)

---

## 1. ¿Qué hace PassGest ahora mismo?

PassGest es un **gestor de contraseñas multiplataforma** (Web + Android) que corre sobre tu propia computadora como servidor local. Es el equivalente a un 1Password o Bitwarden que tú mismo hospedas.

### Funcionalidades 100% operativas hoy:

| # | Funcionalidad | Web | Móvil (Android) |
|---|---|:---:|:---:|
| 1 | Registro de cuenta nueva | ✅ | ✅ |
| 2 | Inicio de sesión con JWT | ✅ | ✅ |
| 3 | Autenticación en 2 pasos (2FA con TOTP / QR) | ✅ | ✅ |
| 4 | Desbloqueo biométrico (Huella / Face ID) | — | ✅ |
| 5 | Guardar contraseña cifrada (AES-256-GCM) | ✅ | ✅ |
| 6 | Ver / Revelar contraseñas | ✅ | ✅ |
| 7 | Copiar contraseña al portapapeles | ✅ | ✅ |
| 8 | Editar contraseña existente | ✅ | ✅ |
| 9 | Eliminar contraseña | ✅ | ✅ |
| 10 | Generador de contraseñas seguras (longitud configurable) | ✅ | ✅ |
| 11 | Buscador de contraseñas en tiempo real | ✅ | ✅ |
| 12 | Indicador de salud de bóveda (% seguridad) | ✅ | ✅ |
| 13 | Sincronización en vivo entre dispositivos (SSE) | ✅ | ✅ |
| 14 | **Exportar respaldo de cuenta** (JSON cifrado) | ✅ | — |
| 15 | **Importar / Restaurar respaldo** (con merge inteligente) | ✅ | — |
| 16 | Perfil de cuenta (nombre, correo, cambio de contraseña) | ✅ | ✅ |
| 17 | Panel de administrador (gestión de usuarios) | ✅ | ✅ |
| 18 | **Respaldo administrativo por usuario** (desde admin) | ✅ | — |
| 19 | Configuración dinámica de URL del servidor | — | ✅ |
| 20 | Modo offline (acceso sin internet a datos en caché) | — | ✅ |

---

## 2. Arquitectura General del Sistema

```
  [Móvil Android] ←──HTTP REST + SSE──┐
  [Navegador Web] ←──HTTP REST + SSE──┤
                                      ▼
                        ┌─────────────────────────┐
                        │  BACKEND Express (3001)  │
                        │  ─────────────────────── │
                        │  Auth JWT + bcrypt        │
                        │  2FA TOTP (speakeasy)     │
                        │  Cifrado AES-256-GCM      │
                        │  SSE Sync en Tiempo Real  │
                        │  Rate Limiting            │
                        │  API Respaldos JSON       │
                        └────────────┬────────────┘
                                     │
                        ┌────────────▼────────────┐
                        │  MongoDB Local (27017)   │
                        │  Base de Datos: passgest │
                        │  Colección: usuarios     │
                        │  Colección: contrasenas  │
                        └─────────────────────────┘
```

**Puertos de operación:**
- Backend API: `http://localhost:3001`
- Frontend Web: `http://localhost:3000`
- MongoDB: `mongodb://localhost:27017/passgest`

---

## 3. Matriz de Estado: Antes vs. Ahora

| Componente | Estado Inicial (Auditoría) | Estado Actual |
| :--- | :--- | :--- |
| **Cifrado de secretos** | ❌ Texto plano en MongoDB | ✅ AES-256-GCM (iv:ciphertext:tag) |
| **API Backend** | ⚠️ Incompleta (solo GET/POST) | ✅ CRUD completo + Respaldos |
| **Colecciones de BD** | ❌ Nombre incorrecto (`gestorContrasenas`) | ✅ Homologado a `passgest` |
| **Frontend Web** | ❌ Roto (sin login, 401s) | ✅ Operativo con 2FA y respaldos |
| **App Móvil Flutter** | ⚠️ Parcial (sin copiar/editar) | ✅ Operativa con biometría y SSE |
| **Sincronización en vivo** | ❌ No existía | ✅ SSE nativo multi-dispositivo |
| **2FA / MFA** | ❌ No existía | ✅ TOTP + QR (Google Authenticator) |
| **Biometría móvil** | ❌ No existía | ✅ Huella / Face ID con `local_auth` |
| **Respaldos** | ❌ No existía | ✅ Exportar e Importar JSON cifrado |
| **Panel de Admin** | ❌ Ruta huérfana | ✅ Gestión de usuarios + respaldo por cuenta |
| **Conexión multi-red** | ❌ Hardcodeado localhost | ✅ Selector dinámico de servidor en móvil |
| **DevOps** | ❌ Sin Git ni Docker | ✅ Git + Docker Compose |

---

## 4. Detalle de Implementación por Componente

### 4.1 Backend (Node.js / Express / MongoDB)

**Archivos clave:**
- [`backend/server.js`](../backend/server.js) — Punto de entrada. Escucha en `0.0.0.0:3001` (accesible desde toda la red local).
- [`backend/config/db.js`](../backend/config/db.js) — Conexión estricta a `mongodb://localhost:27017/passgest`.
- [`backend/models/Usuario.js`](../backend/models/Usuario.js) — Schema con `nombre, correo, contrasena (bcrypt), rol, mfaHabilitado, mfaSecret, ultimoAcceso`.
- [`backend/models/Contrasena.js`](../backend/models/Contrasena.js) — Schema con `usuarioId, servicio, usuario, contrasena (AES-256-GCM), notas, categoria`. Índice compuesto `{usuarioId, servicio}`.
- [`backend/services/encryptionService.js`](../backend/services/encryptionService.js) — AES-256-GCM. Retrocompatible con registros heredados en texto plano.
- [`backend/services/mfaService.js`](../backend/services/mfaService.js) — Generación de secretos TOTP y QR Data URL con `speakeasy` + `qrcode`.
- [`backend/services/syncService.js`](../backend/services/syncService.js) — Pool de clientes SSE por usuario, heartbeat cada 25s.
- [`backend/services/backupService.js`](../backend/services/backupService.js) — Utilidades de respaldo.
- [`backend/middleware/rateLimit.js`](../backend/middleware/rateLimit.js) — Límite de 10 intentos por ventana en `/api/auth`.

**Endpoints disponibles:**

| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| GET | `/api/health` | Estado del servidor | — |
| POST | `/api/auth/registro` | Crear cuenta nueva | — |
| POST | `/api/auth/login` | Iniciar sesión (soporta 2FA) | — |
| GET | `/api/auth/perfil` | Ver datos del perfil | JWT |
| PUT | `/api/auth/cambiar-contrasena` | Cambiar contraseña maestra | JWT |
| POST | `/api/auth/2fa/generar` | Generar QR para activar 2FA | JWT |
| POST | `/api/auth/2fa/activar` | Activar 2FA con código TOTP | JWT |
| POST | `/api/auth/2fa/desactivar` | Desactivar 2FA | JWT |
| GET | `/api/passwords` | Listar todas mis contraseñas | JWT |
| POST | `/api/passwords` | Guardar nueva contraseña | JWT |
| GET | `/api/passwords/:id` | Ver contraseña por ID | JWT |
| PUT | `/api/passwords/:id` | Actualizar contraseña | JWT |
| DELETE | `/api/passwords/:id` | Eliminar contraseña | JWT |
| POST | `/api/passwords/generar` | Generar contraseña aleatoria | JWT |
| GET | `/api/passwords/salud` | Auditoría de salud de bóveda | JWT |
| **GET** | **`/api/passwords/filtraciones`** | **Auditar filtraciones HIBP (k-Anonymity)** | **JWT** |
| **POST** | **`/api/passwords/verificar-filtracion`** | **Verificar 1 clave contra HIBP** | **JWT** |
| **GET** | **`/api/passwords/respaldo/exportar`** | **Descargar respaldo JSON de mi cuenta** | **JWT** |
| **POST** | **`/api/passwords/respaldo/importar`** | **Restaurar respaldo con merge inteligente** | **JWT** |
| GET | `/api/sync/stream` | Canal SSE de sincronización | JWT param |
| GET | `/api/admin/usuarios` | Listar todos los usuarios | JWT + Admin |
| POST | `/api/admin/usuarios` | Crear usuario desde admin | JWT + Admin |
| GET | `/api/admin/usuarios/:id/contrasenas` | Auditar cuentas de un usuario | JWT + Admin |
| **GET** | **`/api/admin/usuarios/:id/respaldo`** | **Descargar respaldo completo de un usuario** | **JWT + Admin** |

### 4.2 Frontend Web (React 18)

**Archivos clave:**
- [`frontend-web/src/pages/Login.js`](../frontend-web/src/pages/Login.js) — Login con soporte dinámico de 2FA (muestra campo de código si el backend lo requiere).
- [`frontend-web/src/pages/Registro.js`](../frontend-web/src/pages/Registro.js) — Registro de cuenta nueva.
- [`frontend-web/src/pages/Gestor.js`](../frontend-web/src/pages/Gestor.js) — Pantalla principal. Incluye:
  - 🔄 **Indicador SSE `⚡ En vivo`** — muestra si la sincronización en tiempo real está activa.
  - 🛡️ **Widget de salud de bóveda** — porcentaje de seguridad, contraseñas débiles/fuertes/repetidas.
  - ➕ **Formulario de agregar/editar** — con categorías, notas y generador deslizable.
  - 👁️ **Revelar/ocultar contraseña** — toggle por tarjeta.
  - 📋 **Copiar al portapapeles** — con retroalimentación visual (✅ Copiado).
  - 🔍 **Búsqueda en tiempo real** por servicio, usuario o categoría.
  - ⚙️ **Modal de perfil**: cambio de contraseña maestra, activación/desactivación 2FA con QR.
  - 📥 **Botón "Descargar respaldo"** — genera un archivo `.json` cifrado de toda la cuenta.
  - 📤 **Botón "Importar respaldo"** — restaura un archivo `.json` con merge inteligente (crea nuevos, actualiza existentes).
- [`frontend-web/src/services/api.js`](../frontend-web/src/services/api.js) — Instancia Axios con interceptor JWT y redirección automática en 401.

### 4.3 Aplicación Móvil (Flutter 3.x — Android)

**Archivos clave:**
- [`passgest_mobile/lib/main.dart`](../passgest_mobile/lib/main.dart) — Inicializa URL del servidor guardada al arrancar. Define todas las rutas de navegación.
- [`passgest_mobile/lib/services/api_service.dart`](../passgest_mobile/lib/services/api_service.dart) — Cliente HTTP con:
  - `baseUrl` configurable y persistente en `SharedPreferences`.
  - Sesión JWT en `FlutterSecureStorage`.
  - Inicialización automática al arrancar.
  - Funciones: `login`, `registro`, `obtenerContrasenas`, `crearContrasena`, `actualizarContrasena`, `eliminarContrasena`, `generarContrasena`, `cambiarUrlServidor`.
- [`passgest_mobile/lib/services/biometric_service.dart`](../passgest_mobile/lib/services/biometric_service.dart) — Verificación de hardware biométrico, autenticación y persistencia de preferencias.
- [`passgest_mobile/lib/screens/login_screen.dart`](../passgest_mobile/lib/screens/login_screen.dart) — Login con:
  - 🖐️ **Desbloqueo biométrico automático** al entrar si hay sesión previa + biometría habilitada.
  - 🔐 **Campo de código 2FA** dinámico (aparece solo cuando el backend lo exige).
  - ⚙️ **Selector de servidor + Auto-descubrimiento Wi-Fi** (icono en AppBar y badge en Login): permite cambiar entre Wi-Fi local (`192.168.1.230`), emulador (`10.0.2.2`), USB ADB (`localhost`) o URL de túnel/nube; incluye botón **Buscar en Wi-Fi** y recuperación automática ante cambios de IP DHCP al iniciar sesión.
- [`passgest_mobile/android/app/src/main/AndroidManifest.xml`](../passgest_mobile/android/app/src/main/AndroidManifest.xml) — Habilitado `android:usesCleartextTraffic="true"` (obligatorio en Android 9+ para peticiones HTTP en red local) junto a permisos biométricos.
- [`passgest_mobile/lib/screens/home_screen.dart`](../passgest_mobile/lib/screens/home_screen.dart) — Bóveda responsiva (1, 2 o 3 columnas según el ancho de pantalla), AppBar adaptable con menú `⋮` en pantallas compactas, SSE en vivo, modal de cuenta y monitor HIBP.
- [`passgest_mobile/windows/runner/win32_window.cpp`](../passgest_mobile/windows/runner/win32_window.cpp) — Ventana redimensionable de escritorio con tamaño mínimo de `360x540`.
  - 🔄 **Stream SSE** en tiempo real (actualiza la lista al detectar cambios en otros dispositivos).
  - 👤 **Modal de cuenta**: toggle biometría, nombre de usuario, perfil.
  - 🔍 **Búsqueda** de contraseñas.
  - 👁️ **Revelar/ocultar** contraseñas por tarjeta.
  - 📋 **Copiar al portapapeles** con 1 toque.
  - ➕ **Agregar y editar** contraseñas.
  - 🗑️ **Eliminar** con confirmación.
  - 🔧 **Panel de administrador** accesible si el usuario tiene `rol: admin`.
- [`passgest_mobile/lib/screens/admin_panel_screen.dart`](../passgest_mobile/lib/screens/admin_panel_screen.dart) — Lista de usuarios del sistema con sus contraseñas enmascaradas (vista de auditoría).
- [`passgest_mobile/android/app/src/main/kotlin/.../MainActivity.kt`](../passgest_mobile/android/app/src/main/kotlin/com/example/passgest_mobile/MainActivity.kt) — Extendida a `FlutterFragmentActivity` (requerido por `local_auth` para biometría en Android).

### 4.4 DevOps y Control de Versiones

- **Git:** Repositorio inicializado con `.gitignore` exhaustivo (excluye `.env`, `node_modules`, `build/`, respaldos `.json`).
- **Docker Compose:** [`docker-compose.yml`](../docker-compose.yml) — Levanta MongoDB 7.0 y el Backend Express en contenedores con un solo `docker compose up -d`.
- **Dockerfile:** [`backend/Dockerfile`](../backend/Dockerfile) — Imagen del backend lista para producción.
- **Commits:** 7 commits en rama `master`, último en `c464d1d`.

---

## 5. Alineación con MongoDB (Datos Reales en Compass)

**Base de Datos activa:** `passgest`

| Colección | Campos principales | Índices |
|-----------|-------------------|---------|
| `usuarios` | `_id, correo, nombre, contrasena (bcrypt), rol, mfaHabilitado, mfaSecret, ultimoAcceso, createdAt` | `_id_`, `correo_1 (unique)` |
| `contrasenas` | `_id, usuarioId, servicio, usuario, contrasena (AES-256-GCM), notas, categoria, createdAt` | `_id_`, `usuarioId_1`, `usuarioId_1_servicio_1` |

**Cuentas existentes en producción:**

| Correo | Nombre | Rol |
|--------|--------|-----|
| `pack3602176@hotmail.com` | Administrador | `admin` |
| `requiemhd12@gmail.com` | Christian de Jesus | `usuario` |
| `bayonetta1085@gmail.com` | Amanda Lopez | `usuario` |

---

## 6. Conectividad: Red Local vs. Internet

PassGest está diseñado para correr en tu PC como servidor central. Los escenarios de conexión son:

| Escenario | URL del servidor | Configuración requerida |
|-----------|-----------------|------------------------|
| **Mismo Wi-Fi de casa** | `http://192.168.1.230:3001/api` | Ninguna. Si el router cambia la IP, la app la re-descubre automáticamente o con **Buscar en Wi-Fi**. |
| **Celular Android por USB (ADB)** | `http://localhost:3001/api` | Ejecutar `adb reverse tcp:3001 tcp:3001` en la PC (funciona aunque cambie la IP). |
| **Emulador Android en la PC** | `http://10.0.2.2:3001/api` | Nada. El emulador usa esta IP para acceder al host. |
| **Celular con datos móviles (4G/5G)** | URL pública del túnel | Ejecutar `npx localtunnel --port 3001` en la PC. Pegar la URL en la app móvil. |
| **Producción en la nube** | URL del servidor cloud | Variables de entorno cloud + HTTPS. |

> **IP local actual de la PC:** `192.168.1.230` (al arrancar `server.js`, imprime automáticamente todas las IPs Wi-Fi activas).  
> El backend escucha en `0.0.0.0:3001` y `AndroidManifest.xml` cuenta con `android:usesCleartextTraffic="true"` para permitir tráfico HTTP en red local desde Android.

**Selector dinámico de servidor en la app móvil:**  
En la pantalla de login, el ícono ⚙️ (esquina superior derecha) permite cambiar la URL sin recompilar la app. La selección se guarda en `SharedPreferences` y persiste entre sesiones.

---

## 7. Hoja de Ruta de Escalabilidad: Próximos Pasos

```mermaid
flowchart LR
    P1["✅ P1: Backend & Criptografía"] --> P2["✅ P2: Web & Salud de Bóveda"]
    P2 --> P3["✅ P3: Móvil & Biometría"]
    P3 --> P3b["✅ P3.5: Respaldos & Multi-Red"]
    P3b --> P4["✅ P4: Extensión de Navegador"]
    P4 --> P5["✅ P5: Monitor HIBP"]
    P5 --> P6["✅ P6: CI/CD & Multiplataforma"]
```

### ✅ Fases Completadas

#### Fase 1: Seguridad Criptográfica del Backend
- AES-256-GCM para todos los secretos en reposo (retrocompatible con registros heredados).
- Autenticación JWT con `bcrypt` para contraseñas maestras.
- Rate Limiting en endpoints de autenticación.
- Modelos Mongoose vinculados estrictamente a colecciones `usuarios` y `contrasenas`.

#### Fase 2: Frontend Web Completo
- Pantallas de Login, Registro y Gestor principal.
- 2FA con TOTP, código QR (Google Authenticator / Authy).
- Widget de salud de bóveda (porcentaje, débiles, fuertes, repetidas).
- Sincronización SSE `⚡ En vivo`.
- **Respaldos: Exportar e Importar JSON** (con merge inteligente).

#### Fase 3: App Móvil Flutter (Android / Windows / Web)
- CRUD completo con copiar al portapapeles, revelar y eliminar con confirmación.
- Biometría: Huella dactilar / Face ID con `local_auth` (requiere `FlutterFragmentActivity`).
- 2FA en login móvil.
- Stream SSE en tiempo real.
- Panel de administrador móvil con auditoría.
- **Selector dinámico de servidor** (Wi-Fi local / emulador / túnel / nube).
- **Íconos `.ico` y PNG multiplataforma** generados con `flutter_launcher_icons` + script `.ico`.

---

#### Fase 4: Extensión para Navegadores Web ✅ [IMPLEMENTADA]
- **Estándar:** Manifest V3 (Chrome, Edge, Firefox, Brave) en `extension-navegador/`.
- **Popup:** Muestra las credenciales del sitio activo con un clic, buscador y generador.
- **Content Script:** Inyecta botones de autocompletado en campos `<input type="password">`.
- **Captura de nuevas credenciales:** Detecta registros y ofrece guardarlos en PassGest.
- **Service Worker:** Almacena el token JWT de sesión y soporta URLs remotas (`https://*/*`).

---

#### Fase 5: Monitor de Filtraciones Públicas (Have I Been Pwned) ✅ [IMPLEMENTADA]
- `backend/services/breachService.js` con k-Anonymity (solo los 5 primeros caracteres del SHA-1).
- Endpoints `GET /api/passwords/filtraciones` y `POST /api/passwords/verificar-filtracion`.
- Integración visual en Web (`Gestor.js`) y en App Flutter (`HomeScreen`).

---

#### Fase 6: Pipeline CI/CD y Preparación Cloud ✅ [IMPLEMENTADA]
- **GitHub Actions (`.github/workflows/ci.yml`):** Pruebas automáticas del backend (`npm test`), build de React y `flutter analyze` + `flutter test`.
- **Pruebas Backend (`backend/tests/security.test.js`):** Cobertura para AES-256-GCM, generador criptográfico y HIBP k-Anonymity.
- **Plantilla de despliegue:** `backend/.env.example` y `docker-compose.yml`.

---

### 📋 Puntos Pendientes para Producción / Escala Externa
1. **Despliegue Cloud (MongoDB Atlas + Backend HTTPS + Frontend CDN):** Configurar `MONGODB_URI`, `JWT_SECRET`, `ENCRYPTION_KEY` y `REACT_APP_API_URL` en proveedor cloud.
2. **Licencias Android / Firma APK Release:** Ejecutar `flutter doctor --android-licenses` y configurar `android/key.properties` para distribución en Play Store.
3. **App Escritorio Electron (`app-escritorio/`):** Actualmente los archivos son stubs vacíos (`0 bytes`); opcional si se distribuye `flutter build windows`.
