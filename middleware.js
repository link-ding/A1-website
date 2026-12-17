// Vercel Routing Middleware. Passes every request through unless the
// MAINTENANCE_MODE environment variable is on (see server/maintenance.js).
// Changing the variable on Vercel takes effect after a redeploy.
import { next } from '@vercel/functions';
import { isMaintenanceOn, shouldServeMaintenance, maintenanceResponse } from './server/maintenance.js';

export default function middleware(request) {
  if (!isMaintenanceOn(process.env.MAINTENANCE_MODE)) return next();
  const { pathname } = new URL(request.url);
  if (!shouldServeMaintenance(pathname)) return next();
  return maintenanceResponse({ method: request.method, retryAfter: process.env.MAINTENANCE_RETRY_AFTER });
}
