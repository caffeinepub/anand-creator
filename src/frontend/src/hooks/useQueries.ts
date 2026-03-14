import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Note, SubjectType } from "../backend.d";
import { useActor } from "./useActor";

export function useGetAllNotes() {
  const { actor, isFetching } = useActor();
  return useQuery<Note[]>({
    queryKey: ["notes"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllNotes();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateNote() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      subject,
      purpose,
      content,
    }: {
      id: string;
      subject: SubjectType;
      purpose: string;
      content: string;
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.createNote(id, subject, purpose, content);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });
}

export function useUpdateNote() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      subject,
      purpose,
      content,
    }: {
      id: string;
      subject: SubjectType;
      purpose: string;
      content: string;
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.updateNote(id, subject, purpose, content);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });
}

export function useDeleteNote() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!actor) throw new Error("No actor");
      return actor.deleteNote(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });
}
