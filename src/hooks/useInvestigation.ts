// src/hooks/useInvestigation.ts
//
// Fixes applied:
//   FIX-11: All API calls now target /api/v1/investigations (not /api/investigations)
//   FIX-12: useCreateInvestigation now sends multipart/form-data with a File,
//           not JSON with { title, description }

import { useState, useCallback, useEffect } from 'react';

// ── Types ──────────────────────────────────────────────────────────────────

/** All possible statuses an investigation can be in. */
export type InvestigationStatus =
  | 'idle'
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'failed';

/** Minimal shape of an investigation returned by the API. */
export interface Investigation {
  /** Unique identifier */
  id: string;
  /** Current pipeline status */
  status: InvestigationStatus;
  /** SHA-256 of the uploaded .eml file */
  sha256?: string;
  /** Original filename */
  filename?: string;
  /** Parsed email metadata (when available) */
  metadata?: Record<string, unknown>;
}

// ── useCreateInvestigation ─────────────────────────────────────────────────

export interface UseCreateInvestigationResult {
  /** Upload a .eml File to create a new investigation */
  mutate: (file: File) => Promise<void>;
  /** The created investigation record (available after successful upload) */
  data?: Investigation;
  /** True while the upload is in flight */
  loading: boolean;
  /** Error set when the upload or server returns an error */
  error?: Error;
}

/**
 * Hook to create an investigation by uploading a .eml file.
 *
 * Sends multipart/form-data POST to /api/v1/investigations.
 */
export function useCreateInvestigation(): UseCreateInvestigationResult {
  const [data, setData] = useState<Investigation | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | undefined>();

  const mutate = useCallback(async (file: File) => {
    setLoading(true);
    setError(undefined);
    try {
      const formData = new FormData();
      formData.append('file', file);

      // FIX-11: correct API base path /api/v1/
      const response = await fetch('/api/v1/investigations', {
        method: 'POST',
        body: formData,
        // Do NOT set Content-Type — browser sets it with the correct boundary
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.detail ?? `Upload failed: HTTP ${response.status}`);
      }

      const result: Investigation = await response.json();
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setLoading(false);
    }
  }, []);

  return { mutate, data, loading, error };
}

// ── useInvestigationStatus ─────────────────────────────────────────────────

export interface UseInvestigationStatusResult {
  /** Current status field from the investigation record */
  status: InvestigationStatus | undefined;
  /** True while the initial fetch is in flight */
  loading: boolean;
  /** Error if the fetch failed */
  error?: Error;
}

/**
 * Polls GET /api/v1/investigations/{id} every 5 seconds to track status.
 *
 * FIX-11: uses /api/v1/ base path
 */
export function useInvestigationStatus(
  investigationId: string | undefined,
): UseInvestigationStatusResult {
  const [status, setStatus] = useState<InvestigationStatus | undefined>();
  const [loading, setLoading] = useState(!!investigationId);
  const [error, setError] = useState<Error | undefined>();

  const fetchStatus = useCallback(async () => {
    if (!investigationId) return;
    try {
      // FIX-11: correct API path — status is a field in the investigation record
      const res = await fetch(`/api/v1/investigations/${investigationId}`);
      if (!res.ok) {
        throw new Error(`Failed to fetch investigation: HTTP ${res.status}`);
      }
      const data: Investigation = await res.json();
      setStatus(data.status);
      setError(undefined);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setLoading(false);
    }
  }, [investigationId]);

  useEffect(() => {
    if (!investigationId) return;
    fetchStatus();
    const interval = setInterval(fetchStatus, 5_000);
    return () => clearInterval(interval);
  }, [investigationId, fetchStatus]);

  return { status, loading, error };
}
