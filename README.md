# Maqueta Virtual 3D

Sitio web interactivo de una maqueta arquitectónica 3D construido con **Three.js** y empaquetado con **Vite**. Está preparado para desplegarse en **Vercel**.

## Requisitos

- Node.js **20.19+** (recomendado Node 22)
- npm 10+

## Instalar dependencias

```bash
npm install
```

## Iniciar el servidor de desarrollo

```bash
npm run dev
```

Abre automáticamente `http://localhost:5173`. El servidor escucha en toda la red local (`host: true`), útil para probar desde el móvil.

## Compilar para producción

```bash
npm run build
```

Genera la carpeta `dist/` con los archivos optimizados (HTML, CSS, JS y los modelos 3D de `public/assets`).

## Previsualizar el build de producción

```bash
npm run preview
```

Disponible en `http://localhost:4173`.

## Desplegar en Vercel

### Opción A: desde la web de Vercel (recomendado)

1. Sube el repositorio a GitHub/GitLab/Bitbucket.
2. En [vercel.com](https://vercel.com) elige **Add New → Project** e importa el repositorio.
3. Vercel detecta Vite automáticamente. Si no, usa:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
4. Pulsa **Deploy**.

La configuración también está declarada en `vercel.json`, por lo que no hace falta ajustarla manualmente.

### Opción B: desde la terminal con Vercel CLI

```bash
npm install -g vercel
vercel login
vercel          # despliegue de preview
vercel --prod   # despliegue a producción
```

O usando el script incluido:

```bash
npm run deploy
```

## Scripts disponibles

| Comando           | Descripción                                      |
| ----------------- | ------------------------------------------------ |
| `npm install`     | Instala las dependencias del proyecto.           |
| `npm run dev`     | Servidor de desarrollo con recarga en caliente.  |
| `npm run build`   | Compila el sitio para producción en `dist/`.     |
| `npm run preview` | Sirve localmente el resultado del build.         |
| `npm run deploy`  | Despliega a producción con Vercel CLI.           |

## Estructura del proyecto

```
.
├── index.html          # Página principal (entrada de Vite)
├── styles.css          # Estilos globales
├── three.js            # Lógica principal de la escena 3D
├── src/
│   ├── floorsData.js   # Datos de pisos, tipologías y planos SVG
│   └── interior3d.js   # Construcción de interiores en 3D
├── public/
│   └── assets/x/       # Modelo GLTF/GLB y licencia (servidos tal cual)
├── vite.config.js      # Configuración de Vite
├── vercel.json         # Configuración de despliegue en Vercel
└── package.json
```

> Los archivos de `public/` se copian sin transformar a la raíz de `dist/`, por eso el modelo se carga con la ruta `assets/x/scene.gltf` tanto en desarrollo como en producción.

## Notas

- Three.js se instala como dependencia local (`three@0.170.0`); ya no se carga desde un CDN ni se usa un `importmap`.
- Si actualizas Three.js, revisa que los imports de `three/examples/jsm/Addons.js` sigan siendo compatibles.
