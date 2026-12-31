import 'dotenv/config';
import express from 'express';
import path from 'path';

/**
 * Aschenwald Local Server (0 Paid AI Image API Calls).
 * Serves the Vite app in development and the compiled `dist/` bundle + static assets
 * (`public/assets/parts/`, `public/assets/creatures/`, `public/assets/spielstand-daten.json`)
 * in production.
 */
async function startServer(): Promise<void> {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      app: 'aschenwald',
      fusionMode: 'local-2d-canvas',
      liveImageApi: false,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Aschenwald Server aktiv auf http://0.0.0.0:${PORT} (100% lokale 2D-Fusion, 0 Live-API-Calls)`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
