# Drifcloud

Aplicación web de almacenamiento en la nube con estructura jerárquica de carpetas, subida/descarga de archivos, papelera y búsqueda.

## Stack

- **Backend:** Node.js + Express 5 + Sequelize + SQLite
- **Frontend:** Vue 3 + Pinia + Vue Router 5 + Vite

## Requisitos

- Node.js 18+

## Inicio rápido

### 1. Backend

```bash
cd cloud-API
npm install
npm start
```

El servidor arranca en `http://localhost:3000`. Al iniciar se crea automáticamente la base de datos SQLite y el folder global "Drifcloud".

### 2. Frontend

```bash
cd cloud-storage
npm install
npm run dev
```

La aplicación se abre en `http://localhost:5173`.

## Estructura

```
cloud-API/          → Backend (Express + Sequelize)
  config/            → Configuración de BD
  controllers/       → Lógica de rutas
  models/            → Modelos (User, Folder, File)
  routers/           → Definición de rutas
  public/uploads/    → Archivos subidos

cloud-storage/      → Frontend (Vue 3 + Vite)
  src/
    view/            → Páginas (home, login, register, dashboard, join-folder)
    store/           → Stores de Pinia
    components/      → Componentes (header, ItemList)
    router/          → Configuración de rutas
    config/          → Cliente HTTP
```

## Funcionalidades

- Registro e inicio de sesión de usuarios
- Acceso como invitado (nombre generado automáticamente)
- Crear, renombrar y eliminar carpetas y archivos
- Subida y descarga de archivos
- Papelera con restaurar y eliminación permanente
- Búsqueda de archivos y carpetas
- Compartir carpetas mediante clave
- Descarga de carpetas completas como ZIP
