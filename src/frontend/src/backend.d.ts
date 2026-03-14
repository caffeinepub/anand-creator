import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type SubjectType = {
    __kind__: "AI";
    AI: null;
} | {
    __kind__: "DBMS";
    DBMS: null;
} | {
    __kind__: "Custom";
    Custom: string;
} | {
    __kind__: "DataStructures";
    DataStructures: null;
};
export interface Note {
    content: string;
    subject: SubjectType;
    timestamp: bigint;
    purpose: string;
}
export interface backendInterface {
    createNote(id: string, subject: SubjectType, purpose: string, content: string): Promise<void>;
    deleteNote(id: string): Promise<void>;
    getAllNotes(): Promise<Array<Note>>;
    getNotesBySubject(subject: SubjectType): Promise<Array<Note>>;
    readNote(id: string): Promise<Note>;
    updateNote(id: string, subject: SubjectType, purpose: string, content: string): Promise<void>;
}
