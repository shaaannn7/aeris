export interface Investigation {
  id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  result?: unknown;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export async function createInvestigation(file: File): Promise<Investigation> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/v1/investigations', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Upload failed' }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

export async function getInvestigation(id: string): Promise<Investigation> {
  const response = await fetch(`/api/v1/investigations/${id}`);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Fetch failed' }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

export async function pollInvestigation(
  id: string,
  options: {
    intervalMs?: number;
    timeoutMs?: number;
    onUpdate?: (investigation: Investigation) => void;
  } = {}
): Promise<Investigation> {
  const { intervalMs = 2000, timeoutMs = 60000, onUpdate } = options;
  const startTime = Date.now();

  while (true) {
    const investigation = await getInvestigation(id);

    if (onUpdate) {
      onUpdate(investigation);
    }

    if (investigation.status === 'completed' || investigation.status === 'failed') {
      return investigation;
    }

    if (Date.now() - startTime > timeoutMs) {
      throw new Error(`Polling timeout after ${timeoutMs}ms`);
    }

    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}