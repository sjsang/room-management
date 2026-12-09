import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";

export type Property = {
    id: number;
    name: string;
    address: string | null;
    bankBin: string | null;
    bankAccount: string | null;
    bankAccountName: string | null;
};

export type PropertyInput = {
    name: string;
    address: string;
    bankBin: string;
    bankAccount: string;
    bankAccountName: string;
};

export function useProperty() {
    return useQuery({
        queryKey: ["property"],
        queryFn: async () => (await api<{ property: Property }>("/property")).property
    });
}

export function useSaveProperty() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (v: PropertyInput) =>
            api<{ property: Property }>("/property", { method: "PUT", body: v }),
        onSuccess: (r) => qc.setQueryData(["property"], r.property)
    });
}