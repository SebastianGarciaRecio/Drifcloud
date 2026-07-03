export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export async function apiFetch(path, options = {}) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
        credentials: "include",
        ...options,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        const message =
            data?.error ||
            data?.errors?.[0]?.msg ||
            `Error ${response.status}`;
        throw new Error(message);
    }

    return data;
}
