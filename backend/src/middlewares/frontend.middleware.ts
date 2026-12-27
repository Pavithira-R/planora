import path from 'path';
import express, { Router } from 'express';

/**
 * Serves the built website from `dir`. Page addresses such as /projects/5 are
 * handled by React in the browser, so they all get index.html. Unknown /api and
 * /assets addresses are left alone and get the usual JSON 404.
 */
export const serveFrontend = (dir: string): Router => {
  const router = Router();

  // Built files have a content hash in their name, so browsers can keep them
  router.use('/assets', express.static(path.join(dir, 'assets'), { immutable: true, maxAge: '180d' }));
  router.use(express.static(dir, { index: false }));

  router.get(/^(?!\/(api|socket\.io|assets)(\/|$))/, (_req, res) => {
    // Always check for a new version of the page itself
    res.set('Cache-Control', 'no-cache');
    res.sendFile('index.html', { root: dir });
  });

  return router;
};
