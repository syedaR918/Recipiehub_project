# RecipeHub

RecipeHub is a React, Express, MongoDB, and React Native monorepo.

## Applications

- `frontend`: React + Vite + TypeScript web application
- `backend`: Node.js + Express + TypeScript REST API
- `mobile`: React Native + Expo mobile application
- MongoDB is used by the backend, either locally or with MongoDB Atlas

## Prerequisites

- Node.js 22 or newer
- npm 10 or newer
- Docker Desktop (recommended for local MongoDB)
- Expo Go or an emulator/simulator for mobile development

## Install

```powershell
npm.cmd run install:all
```

Copy the environment templates before starting the applications:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
Copy-Item mobile\.env.example mobile\.env
```

## Run MongoDB

```powershell
docker compose up -d mongodb
```

## Run applications

Web frontend and backend together:

```powershell
npm.cmd run dev
```

Frontend only:

```powershell
npm.cmd run dev:frontend
```

Backend only:

```powershell
npm.cmd run dev:backend
```

Mobile app:

```powershell
npm.cmd run dev:mobile
```

Then open the Expo URL shown in the terminal, or press `a` for Android, `i` for iOS on macOS, or `w` for web.

## Build

```powershell
npm.cmd run build
```
