import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";

export type Room = {
    id: number;
    name: string;
    basePrice: number;
    note: string | null;
    status: "OCCUPIED" | "VACANT";
    leaseId: number | null;
    tenantName: string | null;
};

export type RoomInput = {
    name: string;
    basePrice: number;
    note: string
};

export function useRooms() {
    return useQuery({
        queryKey: ["rooms"],
        queryFn: async () => (await api<{ rooms: Room[] }>("/rooms")).rooms
    });
}

export function useSaveRoom(id?: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (v: RoomInput) =>
            id
                ? api<{ rooms: Room }>(`/rooms/${id}`, { method: "PUT", body: v })
                : api<{ rooms: Room }>("/rooms", { method: "POST", body: v }),
        onSuccess: () => qc.invalidateQueries({ queryKey: ["rooms"] })
    });
}

export function useDeleteRoom() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => api(`/rooms/${id}`, { method: "DELETE" }),
        onSuccess: () => qc.invalidateQueries({ queryKey: ["rooms"] })
    })
}