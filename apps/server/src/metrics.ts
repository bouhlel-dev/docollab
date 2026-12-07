import {
  collectDefaultMetrics,
  Counter,
  Gauge,
  Histogram,
  Registry,
} from '@prometheus-io/client';

export const metricsRegistry = new Registry();

collectDefaultMetrics({
  register: metricsRegistry,
  prefix: 'docollab_',
});

export const httpRequestsTotal = new Counter({
  name: 'docollab_http_requests_total',
  help: 'Total HTTP requests handled by the API.',
  labelNames: ['method', 'route', 'status'] as const,
  registers: [metricsRegistry],
});

export const httpRequestDurationSeconds = new Histogram({
  name: 'docollab_http_request_duration_seconds',
  help: 'HTTP request duration in seconds.',
  labelNames: ['method', 'route', 'status'] as const,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
  registers: [metricsRegistry],
});

export const wsConnections = new Gauge({
  name: 'docollab_ws_connections',
  help: 'Active WebSocket collaboration connections on this instance.',
  registers: [metricsRegistry],
});

export const wsConnectionEventsTotal = new Counter({
  name: 'docollab_ws_connection_events_total',
  help: 'Collaboration connection lifecycle events.',
  labelNames: ['event'] as const,
  registers: [metricsRegistry],
});

export const documentsTotal = new Gauge({
  name: 'docollab_documents_total',
  help: 'Number of documents in the store.',
  registers: [metricsRegistry],
});

export function trackWsConnect(): void {
  wsConnections.inc();
  wsConnectionEventsTotal.inc({ event: 'connect' });
}

export function trackWsDisconnect(): void {
  wsConnections.dec();
  wsConnectionEventsTotal.inc({ event: 'disconnect' });
}
