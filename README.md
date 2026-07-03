# Drifcloud

Aplicación web de almacenamiento en la nube con estructura jerárquica de carpetas, subida/descarga de archivos, papelera y búsqueda.

## Stack

| Capa | Tecnología |
|------|-----------|
| Backend | Node.js + Express 5 + Sequelize + SQLite |
| Frontend | Vue 3 + Pinia + Vue Router 5 + Vite |

## Requisitos

- **Node.js 18+** (versión recomendada)
- **npm** (viene con Node.js)

## Inicio rápido

### 1. Backend (servidor)

Abre una terminal y ejecuta:

```bash
cd cloud-API
npm install
npm start
```

El servidor arrancará en `http://localhost:3000`.

> En el primer inicio se crea automáticamente la base de datos SQLite y la carpeta global "Drifcloud".

### 2. Frontend (interfaz)

Abre **otra terminal** y ejecuta:

```bash
cd cloud-storage
npm install
npm run dev
```

La aplicación se abrirá en `http://localhost:5173`.

> **Importante:** Debes tener las dos terminales abiertas al mismo tiempo. La aplicación no funcionará si solo ejecutas una.

### 3. Usar la aplicación

Una vez ambos servidores estén corriendo:

1. Ve a `http://localhost:5173`
2. Puedes **registrarte** con email y contraseña, o hacer clic en **"Comenzar"** para entrar como invitado
3. Explora, crea carpetas, sube archivos, comparte carpetas con clave, usa la papelera...

## Estructura del proyecto

```
cloud-API/              → Backend (Express + Sequelize + SQLite)
  config/               → Configuración de base de datos
  controllers/          → Lógica de las rutas
  models/               → Modelos (User, Folder, File)
  routers/              → Definición de rutas REST
  public/uploads/       → Archivos subidos

cloud-storage/          → Frontend (Vue 3 + Vite)
  src/view/             → Páginas (home, login, register, dashboard, join-folder)
  src/store/            → Stores de Pinia (estado global)
  src/components/       → Componentes reutilizables (header, ItemList)
  src/router/           → Configuración de rutas
  src/config/           → Cliente HTTP para comunicarse con el backend
```

## Funcionalidades

- Registro e inicio de sesión de usuarios
- Acceso como invitado (sin registro)
- Crear, renombrar y eliminar carpetas y archivos
- Subida y descarga de archivos (imágenes, videos, documentos)
- Papelera con restaurar y eliminación permanente
- Búsqueda de archivos y carpetas por nombre
- Compartir carpetas mediante clave de acceso
- Descarga de carpetas completas como ZIP
- Árbol de carpetas expandible en el panel lateral

## Personalización

Si necesitas cambiar puertos o configuración, revisa los archivos:

- `cloud-API/.env.example` → Variables de entorno del backend (renombrar a `.env`)
- `cloud-storage/src/config/api.js` → URL de la API del backend

## Despliegue en producción

Este proyecto está preparado para desplegarse en:

- **Frontend** → [Vercel](https://vercel.com) (configuración en `cloud-storage/vercel.json`)
- **Backend** → [Render](https://render.com) (usa PostgreSQL vía `DATABASE_URL`)
