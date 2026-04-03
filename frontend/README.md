# Skribbl.io Clone

A multiplayer drawing and guessing game built with React, TypeScript, Node.js, and Socket.IO.

## Features

- Create and join rooms (public/private)
- Real-time drawing with WebSockets
- Turn-based gameplay
- Word guessing with scoring
- Chat functionality

## Tech Stack

- Frontend: React + TypeScript + Vite
- Backend: Node.js + Express + Socket.IO
- Database: SQLite (for words)

## Local Development

1. Install dependencies:

   ```bash
   npm install
   cd backend && npm install
   ```

2. Start the backend:

   ```bash
   cd backend && npm start
   ```

3. Start the frontend:

   ```bash
   npm run dev
   ```

4. Open http://localhost:5173

## Deployment

The app is deployed on [Railway](https://railway.app) or [Render](https://render.com).

Live URL: [https://your-skribbl-clone.onrender.com](https://your-skribbl-clone.onrender.com)

## Architecture

- WebSockets handle real-time drawing, guesses, and game state
- Canvas API for drawing
- OOP classes for Room, Player, Game logic

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(["dist"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ["./tsconfig.node.json", "./tsconfig.app.json"],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
]);
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from "eslint-plugin-react-x";
import reactDom from "eslint-plugin-react-dom";

export default defineConfig([
  globalIgnores(["dist"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs["recommended-typescript"],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ["./tsconfig.node.json", "./tsconfig.app.json"],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
]);
```
