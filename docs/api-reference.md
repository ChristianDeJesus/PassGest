# 📘 Referencia de la API REST - PassGest

Base URL: `http://localhost:3001/api`

Todas las respuestas utilizan el formato `application/json`. Los endpoints protegidos requieren el encabezado:
```http
Authorization: Bearer <token_jwt>
```

---

## 1. Autenticación (`/api/auth`)

### 1.1 Iniciar Sesión
- **Método:** `POST`
- **Ruta:** `/api/auth/login`
- **Acceso:** Público (Protegido por Rate Limiter)
- **Cuerpo (JSON):**
  ```json
  {
    "correo": "usuario@correo.com",
    "contrasena": "MiPasswordSegura123!"
  }
  ```
- **Respuesta Exitosa (`200 OK`):**
  ```json
  {
    "ok": true,
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "usuario": {
      "id": "66a0123...",
      "_id": "66a0123...",
      "correo": "usuario@correo.com",
      "nombre": "Juan Pérez",
      "rol": "usuario"
    }
  }
  ```

---

### 1.2 Registrar Usuario
- **Método:** `POST`
- **Ruta:** `/api/auth/registro`
- **Acceso:** Público
- **Cuerpo (JSON):**
  ```json
  {
    "nombre": "Juan Pérez",
    "correo": "usuario@correo.com",
    "contrasena": "MiPasswordSegura123!"
  }
  ```
- **Respuesta Exitosa (`201 Created`):**
  ```json
  {
    "ok": true,
    "mensaje": "Usuario registrado exitosamente",
    "token": "eyJhbGciOiJIUzI1Ni...",
    "usuario": {
      "id": "66a0123...",
      "correo": "usuario@correo.com",
      "nombre": "Juan Pérez",
      "rol": "usuario"
    }
  }
  ```

---

## 2. Gestión de Contraseñas (`/api/passwords`)

*Todos los endpoints de esta sección requieren autenticación con token Bearer.*

### 2.1 Listar Contraseñas
- **Método:** `GET`
- **Ruta:** `/api/passwords`
- **Respuesta Exitosa (`200 OK`):**
  ```json
  {
    "ok": true,
    "datos": [
      {
        "_id": "66a0567...",
        "servicio": "GitHub",
        "usuario": "dev@correo.com",
        "contrasena": "MiPasswordEnTextoPlanoDescifrado",
        "notas": "Token con acceso a repos",
        "categoria": "Trabajo",
        "createdAt": "2026-11-23T12:00:00.000Z"
      }
    ]
  }
  ```

---

### 2.2 Guardar Nueva Contraseña
- **Método:** `POST`
- **Ruta:** `/api/passwords`
- **Cuerpo (JSON):**
  ```json
  {
    "servicio": "Netflix",
    "usuario": "familia@correo.com",
    "contrasena": "ClaveDeStreaming2026$",
    "notas": "Pantalla 4",
    "categoria": "Streaming"
  }
  ```
- **Respuesta Exitosa (`201 Created`):**
  ```json
  {
    "ok": true,
    "mensaje": "Contraseña guardada y cifrada correctamente",
    "datos": {
      "_id": "66a0890...",
      "servicio": "Netflix",
      "usuario": "familia@correo.com",
      "notas": "Pantalla 4",
      "categoria": "Streaming"
    }
  }
  ```

---

### 2.3 Generar Contraseña Aleatoria Segura
- **Método:** `POST`
- **Ruta:** `/api/passwords/generar`
- **Cuerpo (JSON):**
  ```json
  {
    "longitud": 20,
    "mayus": true,
    "minus": true,
    "numeros": true,
    "simbolos": true
  }
  ```
- **Respuesta Exitosa (`200 OK`):**
  ```json
  {
    "ok": true,
    "contrasena": "k7#Pz!9xQ@2vL&m8$Wb1"
  }
  ```

---

### 2.4 Actualizar Contraseña
- **Método:** `PUT`
- **Ruta:** `/api/passwords/:id`
- **Cuerpo (JSON):**
  ```json
  {
    "servicio": "Netflix Actualizado",
    "contrasena": "NuevaClave2026!"
  }
  ```
- **Respuesta Exitosa (`200 OK`):**
  ```json
  {
    "ok": true,
    "mensaje": "Contraseña actualizada correctamente"
  }
  ```

---

### 2.5 Eliminar Contraseña
- **Método:** `DELETE`
- **Ruta:** `/api/passwords/:id`
- **Respuesta Exitosa (`200 OK`):**
  ```json
  {
    "ok": true,
    "mensaje": "Contraseña eliminada correctamente"
  }
  ```

---

## 3. Administración (`/api/admin`)

*Requiere token Bearer con `rol === 'admin'`.*

### 3.1 Listar Todos los Usuarios
- **Método:** `GET`
- **Ruta:** `/api/admin/usuarios`
- **Respuesta Exitosa (`200 OK`):**
  ```json
  {
    "ok": true,
    "usuarios": [
      {
        "_id": "66a0123...",
        "nombre": "Juan Pérez",
        "correo": "usuario@correo.com",
        "rol": "usuario",
        "cantidadContrasenas": 14,
        "createdAt": "2026-11-20T10:00:00.000Z"
      }
    ]
  }
  ```

---

### 3.2 Auditoría de Cuentas de un Usuario
- **Método:** `GET`
- **Ruta:** `/api/admin/usuarios/:id/contrasenas`
- **Respuesta Exitosa (`200 OK`):**
  *(Nótese que por privacidad, las contraseñas reales nunca se revelan al administrador)*
  ```json
  {
    "ok": true,
    "contrasenas": [
      {
        "_id": "66a0890...",
        "servicio": "Netflix",
        "usuario": "familia@correo.com",
        "contrasena": "••••••••••••",
        "categoria": "Streaming"
      }
    ]
  }
  ```

---

## 4. Sincronización en Tiempo Real (`/api/sync`)

### 4.1 Canal de Eventos Server-Sent Events (SSE)
- **Método:** `GET`
- **Ruta:** `/api/sync/stream`
- **Autenticación:** Encabezado `Authorization: Bearer <token>` o parámetro de consulta `?token=<token>`.
- **Formato de Transmisión:** `text/event-stream`
- **Eventos Emitidos:**
  - **Conexión Inicial:**
    ```text
    data: {"tipo":"conectado","mensaje":"Sincronización en tiempo real activa"}
    ```
  - **Latido (Keep-Alive):** Cada 25 segundos para mantener activo el túnel:
    ```text
    : keep-alive
    ```
  - **Notificación de Cambio en Bóveda:**
    ```text
    data: {"accion":"crear|actualizar|eliminar","id":"...","servicio":"...","timestamp":"..."}
    ```
- **Clientes Compatibles:** Web (`EventSource` nativo) y Flutter (`http.Request` + streaming).

---

## 5. Perfil de Usuario y 2FA (`/api/auth`)

### 5.1 Consultar Perfil de la Cuenta
- **Método:** `GET`
- **Ruta:** `/api/auth/perfil`
- **Respuesta:** `{ ok: true, usuario: { nombre, correo, rol, mfaHabilitado, totalContrasenas } }`

### 5.2 Cambiar Contraseña Maestra
- **Método:** `PUT`
- **Ruta:** `/api/auth/cambiar-contrasena`
- **Cuerpo:** `{ "contrasenaActual": "...", "contrasenaNueva": "..." }`

### 5.3 Generar Código QR para 2FA
- **Método:** `POST`
- **Ruta:** `/api/auth/2fa/generar`
- **Respuesta:** `{ ok: true, qrDataUrl: "data:image/png;base64...", secretoTemporal: "..." }`

### 5.4 Confirmar y Activar 2FA
- **Método:** `POST`
- **Ruta:** `/api/auth/2fa/activar`
- **Cuerpo:** `{ "token2FA": "123456", "secretoTemporal": "..." }`

### 5.5 Desactivar 2FA
- **Método:** `POST`
- **Ruta:** `/api/auth/2fa/desactivar`
- **Cuerpo:** `{ "contrasena": "MiPasswordMaestra" }`

