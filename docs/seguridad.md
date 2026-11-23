# 🛡️ Protocolo Criptográfico y Modelo de Seguridad

Este documento detalla los principios de diseño y protocolos de seguridad implementados en **PassGest**.

---

## 1. Cifrado en Reposo: AES-256-GCM

El algoritmo seleccionado para proteger los secretos de los usuarios es **AES-256 en modo Galois/Counter Mode (GCM)**.

### Características del Modo GCM:
- **Confidencialidad:** Cifrado simétrico de 256 bits, estándar utilizado por instituciones financieras y gubernamentales.
- **Autenticidad e Integridad (AEAD):** Genera una etiqueta de autenticación (Authentication Tag) de 16 bytes que valida que el registro cifrado no haya sido manipulado en la base de datos.
- **Vector de Inicialización Único (IV):** Cada contraseña se cifra con un IV aleatorio de 12 bytes (`crypto.randomBytes(12)`). Por ende, dos contraseñas idénticas producen cadenas cifradas completamente distintas en la base de datos.

### Formato de Almacenamiento en Base de Datos:
```
[ 12 Bytes IV (hex) ] : [ Texto Cifrado (hex) ] : [ 16 Bytes Auth Tag (hex) ]
```

Ejemplo real almacenado en MongoDB:
```
4f2a9c18d3e75b019a2e34fc:78a1b920e5c839f12d45a90e381b:a0d1f7e34920c815b392014e7a83d912
```

---

## 2. Hashing de Contraseñas Maestras: Bcrypt

La contraseña de acceso de cada usuario (con la que inicia sesión) **nunca se almacena en texto plano ni se cifra de forma reversible**. En su lugar, se aplica una función de hash unidireccional con **Bcrypt**:
- **Salt Rounds:** 10 rondas de salt criptográfico.
- **Protección contra ataques Rainbow Tables:** Cada hash incluye una semilla aleatoria integrada.
- **Comparación en Tiempo Constante:** Se utiliza `bcrypt.compare` para mitigar ataques de canal lateral basados en temporización (Timing Attacks).

---

## 3. Autenticación y Autorización: JSON Web Tokens (JWT)

- Al iniciar sesión exitosamente en `/api/auth/login`, el servidor genera un token firmado criptográficamente con `JWT_SECRET`.
- El token contiene únicamente información no sensible:
  - `id`: Identificador único de usuario en MongoDB.
  - `rol`: Nivel de privilegio (`usuario` o `admin`).
- **Expiración:** 7 días (`7d`).
- **Validación en Middleware:** Cada petición a rutas privadas valida la firma del token; si ha expirado o está alterado, responde con `401 Unauthorized`.

---

## 4. Protección contra Ataques de Fuerza Bruta (Rate Limiting)

El middleware `rateLimitAuth` supervisa las peticiones dirigidas a `/api/auth/login` y `/api/auth/registro`:
- Ventana de tiempo: **15 minutos**.
- Límite máximo: **15 intentos por dirección IP**.
- Si se excede el umbral, el servidor bloquea temporalmente al cliente con código `429 Too Many Requests`.

---

## 5. Principio de Mínimo Privilegio y Privacidad

- En los paneles administrativos, **ningún administrador tiene acceso a las contraseñas descifradas de los usuarios**.
- La consulta de auditoría enmascara las credenciales como `••••••••••••`, permitiendo verificar cantidad y servicios asociados sin vulnerar la privacidad de los secretos.
