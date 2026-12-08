import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "../lib/api";

export type User = {
    id: number,
    phone: string,
    fullName: string | null
};

export function useMe() {
    return useQuery({
        queryKey: ["me"],
        queryFn: async () => {
            try {
                const r = await api<{ user: User }>("/auth/me");
                return r.user;
            } catch (error) {
                if (error instanceof ApiError && error.status === 401) return null;
                throw error;
            }
        },
        staleTime: 5 * 60 * 1000,
        retry: false
    });
}

export function useLogin() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (v: { phone: string; password: string }) =>
            api<{ user: User }>("/auth/login", { method: "POST", body: v }),
        onSuccess: (r) => qc.setQueryData(["me"], r.user)
    });
}

export function useLogout() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: () => api("/auth/logout", { method: "POST" }),
        onSuccess: () => {
            qc.clear();
            qc.setQueryData(["me"], null);
        }
    });
}