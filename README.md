# 🔐 PassGest — Gestor Seguro de Contraseñas Multiplataforma

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node Version](https://img.shields.io/badge/Node-v18%2B-green.svg)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18.3-61dafb.svg)](https://react.dev)
[![Flutter](https://img.shields.io/badge/Flutter-3.x-02569B.svg)](https://flutter.dev)
[![Encryption](https://img.shields.io/badge/Cifrado-AES--256--GCM-red.svg)](#seguridad)

**PassGest** es una solución integral y multiplataforma (Web y Móvil) diseñada para el almacenamiento, generación y sincronización segura de credenciales. Implementa arquitectura cliente-servidor con cifrado autenticado de grado militar **AES-256-GCM** en reposo y tokens **JWT** para autorización.

---

## 🚀 Características Principales

- 🛡️ **Cifrado AES-256-GCM en Reposo:** Tus contraseñas se almacenan cifradas en la base de datos con vector de inicialización (IV) único y etiqueta de autenticación (Auth Tag).
- 🔑 **Autenticación Robusta:** Hashing de contraseñas de usuario con `bcrypt` (10 rondas de salt) y sesiones gestionadas mediante JSON Web Tokens (JWT).
- 🌐 **Frontend Web Dinámico:** Interfaz React reactiva con inicio de sesión, registro, revelado de contraseñas, copia en portapapeles y generador integrado.
- 📱 **App Móvil (Flutter):** Aplicación nativa para Android / iOS / Desktop con soporte de caché offline y tema visual adaptable.
- ⚙️ **Panel de Administración:** Gestión de usuarios del sistema y auditoría de cuentas con protección de privacidad.
- ⚡ **Generador de Contraseñas:** Algoritmo criptográficamente seguro con longitud y conjuntos de caracteres personalizables.
- 🐳 **Despliegue con Docker Compose:** Puesta en marcha completa de MongoDB y la API Backend con un solo comando.

---

## 🧱 Arquitectura del Proyecto

```
📁 PassGest/
├── 📁 backend/              # API REST (Node.js, Express, AES-256-GCM, 2FA, HIBP, SSE)
├── 📁 frontend-web/         # Cliente Web (React 18, React Router, Axios)
├── 📁 passgest_mobile/      # App Multiplataforma (Android / Windows / Web en Flutter 3.x)
├── 📁 extension-navegador/  # Extensión Manifest V3 (Chrome, Edge, Firefox, Brave)
├── 📁 .github/workflows/    # Pipeline CI/CD (GitHub Actions)
├── 📁 docs/                 # Documentación técnica y especificaciones
│   ├── 📄 INFORME_AUDITORIA_Y_PLAN_DE_ACCION.md
│   ├── 📄 api-reference.md
│   └── 📄 seguridad.md
├── 📄 docker-compose.yml    # Orquestación de contenedores (Mongo + Backend)
└── 📄 README.md             # Documentación principal
```

---

## ⚡ Guía de Inicio Rápido

### Opción 1: Con Docker (Recomendado)

Si cuentas con Docker y Docker Compose instalados:

```bash
# 1. Clonar el repositorio
git clone <url-del-repositorio>
cd PassGest

# 2. Levantar MongoDB y la API Backend en segundo plano
docker compose up -d

# 3. Iniciar el Frontend Web
cd frontend-web
npm install
npm start
```

La aplicación web estará disponible en `http://localhost:3000` y la API en `http://localhost:3001`.

---

### Opción 2: Instalación Local Tradicional

#### Requisitos Previos:
- Node.js v18 o superior
- MongoDB Community Server corriendo localmente en el puerto `27017`
- Flutter SDK (opcional, para la app móvil)

#### 1. Configurar y Arrancar el Backend
```bash
cd backend

# Copiar variables de entorno
cp .env.example .env

# Instalar dependencias e iniciar servidor de desarrollo
npm install
npm run dev
```

El servidor estará escuchando en `http://localhost:3001`.  
*(Se creará automáticamente la cuenta de administrador configurada en `.env`)*.

#### 2. Configurar y Arrancar el Frontend Web
```bash
cd ../frontend-web
npm install
npm start
```

#### 3. Ejecutar la Aplicación Móvil (Flutter)
```bash
cd ../passgest_mobile
flutter pub get
flutter run
```

---

## 🔐 Seguridad y Cifrado

El flujo criptográfico garantiza que **ni los administradores del servidor ni volcados no autorizados de la base de datos** expongan los secretos de los usuarios:

```
Texto Plano ---> [ AES-256-GCM + IV Aleatorio (12B) ] ---> iv:ciphertext:tag ---> MongoDB
```

Para más detalles, consulta la [Guía de Seguridad](docs/seguridad.md).

---

## 📖 Documentación Técnica

- 📘 [Referencia de la API REST](docs/api-reference.md)
- 🛡️ [Protocolo Criptográfico y Modelo de Seguridad](docs/seguridad.md)
- 📋 [Informe de Auditoría y Plan de Acción](docs/INFORME_AUDITORIA_Y_PLAN_DE_ACCION.md)
- 📜 [Historial de Cambios (Changelog)](CHANGELOG.md)

---

## 📄 Licencia

Distribuido bajo la Licencia MIT. Consulta `LICENSE` para más información.
