export class ApiError extends Error {
    status: number;
    fields: string[];
    constructor(status: number, message: string, fields: string[] = []) {
        super(message);
        this.status = status;
        this.fields = fields;
    }
}

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: () => void) {
    onUnauthorized = fn;
}

export async function api<T>(
    path: string,
    options: { method?: string; body?: unknown } = {}
): Promise<T> {
    const hasBody = options.body !== undefined;
    const res = await fetch(`/api${path}`, {
        method: options.method ?? "GET",
        headers: hasBody ? { "Content-Type": "application/json" } : undefined,
        body: hasBody ? JSON.stringify(options.body) : undefined,
        credentials: "same-origin",
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
        if (res.status === 401 && !path.startsWith("/auth/")) onUnauthorized?.();
        throw new ApiError(
            res.status,
            data?.error ?? "Có lỗi xảy ra",
            data?.fields ?? []
        );
    }

    return data as T;
}