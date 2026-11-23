# 📋 INFORME DE AUDITORÍA TÉCNICA Y PLAN DE ACCIÓN INTEGRAL
**Proyecto:** PassGest (Gestor de Contraseñas Multiplataforma)  
**Fecha de Auditoría:** 23 de Noviembre de 2026  
**Auditor:** Agente Antigravity / Google DeepMind Team  
**Versión del Documento:** 1.0.0  

---

## 📑 Tabla de Contenidos
1. [Resumen Ejecutivo](#1-resumen-ejecutivo)
2. [Semáforo de Salud y Cobertura por Módulo](#2-semáforo-de-salud-y-cobertura-por-módulo)
3. [Matriz de Hallazgos Detallada por Componente](#3-matriz-de-hallazgos-detallada-por-componente)
   - [3.1 Backend (Node.js / Express / MongoDB)](#31-backend-nodejs--express--mongodb)
   - [3.2 Frontend Web (React)](#32-frontend-web-react)
   - [3.3 Aplicación Móvil (Flutter)](#33-aplicación-móvil-flutter)
   - [3.4 Aplicación de Escritorio (Electron / Flutter Desktop)](#34-aplicación-de-escritorio-electron--flutter-desktop)
   - [3.5 Control de Versiones, Repositorio y DevOps](#35-control-de-versiones-repositorio-y-devops)
4. [Análisis Criptográfico y Brechas de Seguridad Críticas](#4-análisis-criptográfico-y-brechas-de-seguridad-críticas)
5. [Incoherencia del Contrato de Datos (Data Mismatch)](#5-incoherencia-del-contrato-de-datos-data-mismatch)
6. [Arquitectura Objetivo y Flujo Seguro](#6-arquitectura-objetivo-y-flujo-seguro)
7. [Plan de Acción Paso a Paso para Funcionalidad 100%](#7-plan-de-acción-paso-a-paso-para-funcionalidad-100)
8. [Manual y Guía Maestra de Documentación del Proyecto](#8-manual-y-guía-maestra-de-documentación-del-proyecto)

---

## 1. Resumen Ejecutivo

El proyecto **PassGest** fue concebido como un gestor de contraseñas multiplataforma (Web, Móvil y Escritorio) con sincronización mediante API centralizada y respaldos locales.

Tras una inspección estática y dinámica exhaustiva de todos los módulos, el diagnóstico concluye que **el sistema actualmente NO es funcional de extremo a extremo**. Aunque existen avances notables en la interfaz móvil (Flutter) y la estructura inicial del servidor (Express/Mongoose), existen **desconexiones arquitectónicas críticas**, **brechas severas de seguridad** (contraseñas guardadas en texto claro) e **incompatibilidades de interfaz entre el cliente Web y la API**.

> **Riesgo Crítico de Seguridad:** El backend actualmente persiste las credenciales de los usuarios en MongoDB en **texto plano**, a pesar de tener un servicio de cifrado AES-256-GCM implementado pero desconectado. Además, las credenciales de administrador se encuentran fijadas en el código fuente (`server.js`).

---

## 2. Semáforo de Salud y Cobertura por Módulo

| Módulo | Tecnología | Estado Funcional | Nivel de Riesgo | Cobertura de Código |
| :--- | :--- | :---: | :---: | :---: |
| **Backend API** | Node.js / Express / MongoDB | ⚠️ Parcialmente Funcional (50%) | 🔴 Crítico | Media (Sin pruebas unitarias) |
| **Frontend Web** | React 18 | ❌ No Operativo (20%) | 🔴 Alto (Falla 401 en todas las peticiones) | Nula (Sin autenticación) |
| **PassGest Mobile** | Flutter 3.x / Dart | ⚠️ Funcional Básico (65%) | 🟡 Medio | Media (CRUD incompleto en UI) |
| **App Escritorio** | Electron | ❌ Inexistente (0%) | ⚪ N/A (Archivos vacíos en 0 bytes) | 0% |
| **DevOps / Git** | Git / npm | ❌ Inexistente | 🟡 Medio (Sin repositorio `.git` iniciado) | 0% |

---

## 3. Matriz de Hallazgos Detallada por Componente

### 3.1 Backend (Node.js / Express / MongoDB)

1. **Contraseñas almacenadas sin cifrar en MongoDB:**
   - En `models/Contrasena.js` y `routes/passwords.js`, el campo `contrasena` se recibe y se guarda directamente en la base de datos sin transformación.
   - En `services/encryptionService.js` existe una rutina AES-256-GCM funcional, pero **nunca es importada ni ejecutada en `routes/passwords.js`**.
2. **Credenciales maestras fijadas en código fuente:**
   - En `server.js` (líneas 34-35), el correo `pack3602176@hotmail.com` y la contraseña `AdminPassGest2026!` están quemados en texto plano en la función `crearAdminSiNoExiste()`.
3. **Fuga de privacidad en rol de Administrador:**
   - En `routes/admin.js`, la ruta `GET /usuarios/:id/contrasenas` permite a un administrador descargar en texto plano todas las contraseñas de cualquier usuario registrado.
4. **12 Archivos esqueleto vacíos (0 bytes):**
   - `config/env.js` y `config/security.js`
   - `controllers/authController.js`, `controllers/backupController.js` y `controllers/syncController.js`
   - `middleware/encrypt.js` y `middleware/rateLimit.js` (vulnerable a ataques de fuerza bruta en `/login`)
   - `routes/backup.js` y `routes/sync.js`
   - `services/emailService.js`, `services/mfaService.js` y `services/smsService.js`
   - `utils/helpers.js`
5. **Ruptura de arquitectura entre Rutas y Controladores:**
   - `controllers/passwordController.js` fue implementado con métodos completos (`crear`, `obtenerTodas`, `actualizar`, `eliminar`, `generar`), pero **nunca se vinculó a `routes/passwords.js`**.
   - `routes/passwords.js` solo tiene `GET /` y `POST /`; carece de endpoints para actualizar (`PUT /:id`) y borrar (`DELETE /:id`).
6. **Inconsistencia de nombres de base de datos y puertos:**
   - `server.js` se conecta a `mongodb://localhost:27017/passgest`, mientras que `config/db.js` y `.env.example` apuntan a `gestorContrasenas`.
   - `server.js` lee `process.env.PUERTO`, pero el archivo `.env` define `PORT=3001`.
7. **Servicio de respaldos (`backupService.js`) con fallas de diseño:**
   - Ruta rígida absoluta a un binario Windows (`C:\Program Files\MongoDB\mongodb-database-tools\bin\mongodump.exe`).
   - Expresión cron inválida (`*/1440 * * * *`). Los minutos en cron deben estar entre 0 y 59.
   - No está expuesto a través de ninguna ruta API para respaldo manual o descarga.

---

### 3.2 Frontend Web (`frontend-web/`)

1. **Archivo `.env` corrupto:**
   - El archivo `frontend-web/.env` tiene pegado el contenido JSON de un `package.json`, rompiendo la inyección de variables de entorno de React.
2. **Paquetes de servidor en `package.json` de React:**
   - Contiene dependencias como `express`, `mongoose`, `bcrypt`, `cors`, `dotenv` y `jsonwebtoken`. Estos paquetes no deben compilarse en el cliente web y generan sobrepeso y potenciales fallas de build.
3. **Ausencia total de autenticación:**
   - No existe pantalla de Login ni Registro. La aplicación renderiza directamente el componente `Gestor`.
   - `src/services/api.js` no inyecta el token Bearer (`Authorization: Bearer <token>`).
   - Resultado: Al abrir la web, todas las llamadas a `/api/passwords` fallan con código `401 Unauthorized`.
4. **Desfase de endpoints y contrato de datos:**
   - `Gestor.js` consume `PUT /passwords/:id`, `DELETE /passwords/:id` y `POST /passwords/generar`, rutas que no existen en el backend actual.
   - Envía `{ servicio, usuario }`, cuando el backend espera `{ nombre, correo }`.

---

### 3.3 Aplicación Móvil (`passgest_mobile/`)

1. **CRUD incompleto en la experiencia de usuario (`HomeScreen`):**
   - La lista solo visualiza tarjetas con nombre y usuario. No cuenta con:
     - Botón para revelar/ocultar la contraseña.
     - Botón para copiar al portapapeles.
     - Opciones para editar o eliminar la entrada.
   - Las acciones de la AppBar (*Subir a la nube* y *Descargar*) solo disparan `SnackBar` simulados sin lógica real.
2. **Navegación del Administrador huérfana:**
   - La pantalla `AdminPanelScreen` está desarrollada pero no está dada de alta en las rutas de `main.dart`.
   - Cuando un usuario administrador inicia sesión en `login_screen.dart`, es enviado a `/inicio` (la pantalla de usuario normal); no hay botón ni acceso para ir al panel de administración.
3. **Incompatibilidad de esquema en el panel de Admin:**
   - En `admin_panel_screen.dart` (líneas 142-143), se intenta renderizar `c['servicio']` y `c['usuario']`, lo que arroja valores vacíos o nulos ya que el backend devuelve `nombre` y `correo`.
4. **Almacenamiento Local Offline (`local_storage.dart`) desconectado:**
   - La clase `LocalStorage` no se invoca en las pantallas. Si se pierde la conexión con el backend local, la aplicación no tiene caché de contingencia.
5. **Prueba unitaria rota:**
   - `test/widget_test.dart` tiene el código por defecto del contador de Flutter, el cual falla al correr `flutter test`.

---

### 3.4 Aplicación de Escritorio (`app-escritorio/`)

- Los archivos `main.js`, `package.json` y `preload.js` tienen un tamaño de **0 bytes**.
- No existe inicialización de Electron.

---

### 3.5 Control de Versiones, Repositorio y DevOps

- **Sin inicialización de Git:** La carpeta del proyecto no cuenta con `.git`.
- **`package.json` en la raíz desordenado:** Contiene librerías sin scripts ni estructura monorepo formal (`npm workspaces`).
- **Archivos sensibles expuestos:** En `backend/.env` y `backend/respaldos/` existen volcados de bases de datos y claves secretas que deben excluirse de cualquier repositorio público o compartido.

---

## 4. Análisis Criptográfico y Brechas de Seguridad Críticas

### Protocolo de Cifrado Requerido:
1. **Algoritmo:** `AES-256-GCM` (Autenticado).
2. **Componentes del secreto cifrado:**
   - **IV (Initialization Vector):** 12 bytes aleatorios por cada registro (`crypto.randomBytes(12)`).
   - **Ciphertext:** Texto cifrado en hexadecimal.
   - **Auth Tag:** 16 bytes que garantizan que el secreto no ha sido alterado en la base de datos.
3. **Formato en Base de Datos:** `<iv_hex>:<ciphertext_hex>:<tag_hex>`.

---

## 5. Incoherencia del Contrato de Datos (Data Mismatch)

Existe un conflicto directo entre los nombres de campos que utilizan los diferentes módulos:

| Campo Concepto | Backend (`models/Contrasena.js`) | Frontend Web (`Gestor.js`) | Mobile (`home_screen.dart`) | Mobile (`admin_panel_screen.dart`) | **Estándar Propuesto** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Sitio / Servicio** | `nombre` | `servicio` | `nombre` | `servicio` | **`servicio`** |
| **Cuenta / Usuario** | `correo` | `usuario` | `correo` | `usuario` | **`usuario`** |
| **Secreto** | `contrasena` (plano) | `contrasena` | `contrasena` | `contrasena` | **`contrasena` (cifrada)** |
| **Anotaciones** | `notas` | `notas` | `notas` | `notas` | **`notas`** |
| **Categoría** | *(No existe)* | *(No existe)* | *(No existe)* | *(No existe)* | **`categoria`** |

---

## 6. Arquitectura Objetivo y Flujo Seguro

1. **Capa Cliente (React / Flutter / Desktop):** Envía siempre solicitudes HTTP con `Authorization: Bearer <JWT>`. Maneja el portapapeles con limpieza automática temporal.
2. **Capa Gateway / Middleware:** 
   - `express-rate-limit`: Limita intentos fallidos a 5 intentos por cada 15 minutos en `/api/auth/login`.
   - `verificarToken`: Valida el JWT y extrae `req.usuarioId` y `req.rol`.
3. **Capa de Controladores:**
   - Aplica validación estricta de datos de entrada (`express-validator` o `zod`).
   - Invoca el servicio `encryptionService.js` antes de cualquier escritura en MongoDB.
4. **Capa de Persistencia:**
   - MongoDB almacena únicamente textos cifrados en formato `iv:ciphertext:tag`.
   - Ni siquiera una copia no autorizada de la base de datos compromete las contraseñas sin la `ENCRYPTION_KEY`.

---

## 7. Plan de Acción Paso a Paso para Funcionalidad 100%

### Fase 1: Unificación del Backend y Blindaje de Seguridad
- [ ] **Paso 1.1:** Establecer en `models/Contrasena.js` el esquema estándar unificado (`servicio`, `usuario`, `contrasena`, `notas`, `categoria`).
- [ ] **Paso 1.2:** Conectar `services/encryptionService.js` en el controlador para cifrar al guardar (`POST` y `PUT`) y descifrar al listar (`GET`).
- [ ] **Paso 1.3:** Vincular `controllers/passwordController.js` con `routes/passwords.js` implementando el CRUD completo (`GET /`, `POST /`, `PUT /:id`, `DELETE /:id`, `POST /generar`).
- [ ] **Paso 1.4:** Limpiar `server.js`: leer `PORT` desde `.env`, usar `config/db.js` y extraer credenciales de admin a variables de entorno (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).
- [ ] **Paso 1.5:** Implementar `middleware/rateLimit.js` con `express-rate-limit` para proteger `/api/auth/login`.

### Fase 2: Conexión y Reparación del Frontend Web
- [ ] **Paso 2.1:** Limpiar `frontend-web/package.json` removiendo librerías de servidor (`express`, `mongoose`, `bcrypt`, etc.).
- [ ] **Paso 2.2:** Reparar `frontend-web/.env` con `REACT_APP_API_URL=http://localhost:3001/api`.
- [ ] **Paso 2.3:** Crear pantallas de `Login` y `Registro` en React con almacenamiento de token en `localStorage`.
- [ ] **Paso 2.4:** Configurar interceptor en `src/services/api.js` para adjuntar `Authorization: Bearer <token>`.
- [ ] **Paso 2.5:** Actualizar `Gestor.js` con los nombres unificados, función de copiar contraseña al portapapeles y visualización toggle de contraseña.

### Fase 3: Completar y Pulir la App Móvil Flutter
- [ ] **Paso 3.1:** Actualizar `HomeScreen`: agregar botón para copiar contraseña al portapapeles, diálogo para ver detalles completos y opciones de editar/eliminar.
- [ ] **Paso 3.2:** Registrar `/admin` en `main.dart` y agregar botón de navegación condicional si `usuario.rol == 'admin'`.
- [ ] **Paso 3.3:** Corregir campos `servicio` y `usuario` en `admin_panel_screen.dart`.
- [ ] **Paso 3.4:** Conectar `local_storage.dart` para habilitar caché offline de contraseñas.
- [ ] **Paso 3.5:** Corregir `test/widget_test.dart` para que la suite de pruebas pase en verde.

### Fase 4: Definición de la Aplicación de Escritorio
- [ ] **Decisión recomendada:** Compilar `passgest_mobile` para Windows/macOS utilizando el soporte nativo de Flutter Desktop (`flutter build windows`), eliminando la necesidad de mantener un proyecto Electron separado desde cero.
- [ ] *(Alternativa Electron):* Si se requiere Electron, crear `app-escritorio/package.json` con las dependencias mínimas y cargar la versión compilada de `frontend-web`.

### Fase 5: Estructuración del Repositorio y DevOps
- [ ] **Paso 5.1:** Inicializar Git (`git init`) y configurar `.gitignore` exhaustivo.
- [ ] **Paso 5.2:** Crear un archivo `docker-compose.yml` para levantar MongoDB y el Backend con un solo comando (`docker compose up -d`).
- [ ] **Paso 5.3:** Limpiar `package.json` raíz y configurar scripts unificados (`npm run dev:backend`, `npm run dev:web`).

---

## 8. Manual y Guía Maestra de Documentación del Proyecto

Para presentar, mantener y escalar el proyecto con estándares de la industria, se debe organizar la documentación bajo la siguiente estructura formal:

```
📁 PassGest/
│
├── 📄 README.md                 # Carta de bienvenida, stack y arranque rápido
├── 📄 ARCHITECTURE.md           # Decisiones de diseño, diagramas y protocolos
├── 📄 CHANGELOG.md              # Registro histórico de versiones y cambios
├── 📄 LICENSE                   # Licencia de software (MIT / Apache 2.0)
│
└── 📁 docs/
    ├── 📄 api-reference.md      # Especificación completa de endpoints (o Swagger)
    ├── 📄 database-schema.md    # Diccionario de datos y relaciones de MongoDB
    ├── 📄 security-protocol.md  # Modelo criptográfico, gestión de llaves y JWT
    ├── 📄 deployment-guide.md   # Despliegue en local, Docker y producción
    └── 📄 user-manual.md        # Guía de usuario final con capturas de pantalla
```

### 8.1 Plantilla para `README.md`
El archivo raíz debe responder con claridad:
1. **Badges:** Estado de pruebas, versión de Node, versión de Flutter.
2. **Descripción:** Propósito de PassGest y características principales.
3. **Requisitos Previos:** Node v18+, Flutter 3.x, Docker o MongoDB 7.x.
4. **Instalación Rápida:**
   ```bash
   # Clonar y configurar entorno
   git clone <repo-url>
   cp backend/.env.example backend/.env

   # Levantar infraestructura
   docker compose up -d

   # Iniciar backend
   cd backend && npm install && npm run dev

   # Iniciar frontend web
   cd ../frontend-web && npm install && npm start
   ```
5. **Estructura del Proyecto:** Breve explicación de cada carpeta.

### 8.2 Documentación de API (OpenAPI 3.0 / Swagger)
Implementar `swagger-ui-express` en `/api/docs` dentro del backend para probar los endpoints interactivamente, documentando:
- Parámetros de entrada, tipos y validaciones.
- Esquema de respuestas exitosas (`200 OK`, `201 Created`).
- Códigos de error estandarizados (`400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `500 Internal Error`).

### 8.3 Documentación de Código Fuente (Clean Code)
- **Backend (JavaScript):** Usar **JSDoc** en todas las funciones críticas de servicios y controladores:
  ```javascript
  /**
   * Cifra un texto plano mediante AES-256-GCM.
   * @param {string} textoPlano - Contraseña o dato sensible a cifrar.
   * @returns {string} Cadena en formato iv:textoCifrado:tag de autenticación.
   * @throws {Error} Si la clave ENCRYPTION_KEY no tiene 32 bytes.
   */
  ```
- **Mobile (Dart):** Documentar clases y métodos públicos usando `///` para compatibilidad con `dart doc`.

### 8.4 Estándar de Commits y Bitácora (`CHANGELOG.md`)
Adoptar **Conventional Commits**:
- `feat:` Nuevas características (ej. `feat(auth): agregar soporte para MFA con speakeasy`).
- `fix:` Corrección de errores (ej. `fix(crypto): activar cifrado aes-256 en guardado de contraseñas`).
- `docs:` Modificaciones de documentación (ej. `docs: agregar diagrama de arquitectura y guia de api`).
- `refactor:` Mejoras de código sin cambiar funcionalidad externa.
