import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import { Textarea } from "@/components/ui/textarea";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  BookOpen,
  Brain,
  Database,
  Edit3,
  FileText,
  Layers,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { Note, SubjectType } from "./backend.d";
import {
  useCreateNote,
  useDeleteNote,
  useGetAllNotes,
  useUpdateNote,
} from "./hooks/useQueries";

const queryClient = new QueryClient();

type SubjectFilter = "All" | "DataStructures" | "AI" | "DBMS" | "Custom";

const SUBJECT_LABELS: Record<string, string> = {
  All: "All Notes",
  DataStructures: "Data Structures",
  AI: "Artificial Intelligence",
  DBMS: "DBMS",
  Custom: "Custom",
};

const SUBJECT_ICONS: Record<string, React.ReactNode> = {
  All: <BookOpen className="w-4 h-4" />,
  DataStructures: <Layers className="w-4 h-4" />,
  AI: <Brain className="w-4 h-4" />,
  DBMS: <Database className="w-4 h-4" />,
  Custom: <FileText className="w-4 h-4" />,
};

const SUBJECT_COLORS: Record<string, string> = {
  AI: "bg-chart-2/20 text-chart-2 border-chart-2/30",
  DBMS: "bg-chart-4/20 text-chart-4 border-chart-4/30",
  DataStructures: "bg-chart-3/20 text-chart-3 border-chart-3/30",
  Custom: "bg-primary/20 text-primary border-primary/30",
};

function getSubjectLabel(subject: SubjectType): string {
  if (subject.__kind__ === "Custom") return subject.Custom || "Custom";
  return SUBJECT_LABELS[subject.__kind__] || subject.__kind__;
}

function getSubjectColorClass(subject: SubjectType): string {
  return SUBJECT_COLORS[subject.__kind__] || SUBJECT_COLORS.Custom;
}

function subjectMatchesFilter(
  subject: SubjectType,
  filter: SubjectFilter,
): boolean {
  if (filter === "All") return true;
  return subject.__kind__ === filter;
}

type FormData = {
  subject: string;
  customSubject: string;
  purpose: string;
  content: string;
};

const DEFAULT_FORM: FormData = {
  subject: "DataStructures",
  customSubject: "",
  purpose: "",
  content: "",
};

function buildSubjectType(form: FormData): SubjectType {
  if (form.subject === "AI") return { __kind__: "AI", AI: null };
  if (form.subject === "DBMS") return { __kind__: "DBMS", DBMS: null };
  if (form.subject === "DataStructures")
    return { __kind__: "DataStructures", DataStructures: null };
  return { __kind__: "Custom", Custom: form.customSubject };
}

function formatDate(ts: bigint): string {
  const ms = Number(ts / 1_000_000n);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ms));
}

type NoteWithId = Note & { id: string };

function NoteCard({
  note,
  index,
  onEdit,
  onDelete,
}: {
  note: NoteWithId;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2, delay: index * 0.04 }}
      data-ocid={`note.item.${index + 1}`}
      className="note-card bg-card border border-border rounded-lg p-5 flex flex-col gap-3 group"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="font-display font-semibold text-foreground text-base leading-tight truncate">
            {note.purpose}
          </h3>
          <p className="text-xs text-muted-foreground mt-1">
            {formatDate(note.timestamp)}
          </p>
        </div>
        <Badge
          className={`shrink-0 text-xs border font-mono ${getSubjectColorClass(note.subject)}`}
        >
          {getSubjectLabel(note.subject)}
        </Badge>
      </div>

      <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed flex-1">
        {note.content}
      </p>

      <div className="flex gap-2 pt-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          size="sm"
          variant="outline"
          className="h-8 px-3 text-xs border-border hover:border-primary hover:text-primary"
          onClick={onEdit}
          data-ocid={`note.edit_button.${index + 1}`}
        >
          <Edit3 className="w-3 h-3 mr-1" /> Edit
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-8 px-3 text-xs border-border hover:border-destructive hover:text-destructive"
          onClick={onDelete}
          data-ocid={`note.delete_button.${index + 1}`}
        >
          <Trash2 className="w-3 h-3 mr-1" /> Delete
        </Button>
      </div>
    </motion.div>
  );
}

function NoteFormDialog({
  open,
  onClose,
  editNote,
  editId,
}: {
  open: boolean;
  onClose: () => void;
  editNote?: NoteWithId | null;
  editId?: string | null;
}) {
  const createNote = useCreateNote();
  const updateNote = useUpdateNote();

  const [form, setForm] = useState<FormData>(() => {
    if (editNote) {
      return {
        subject: editNote.subject.__kind__,
        customSubject:
          editNote.subject.__kind__ === "Custom"
            ? (editNote.subject as { __kind__: "Custom"; Custom: string })
                .Custom
            : "",
        purpose: editNote.purpose,
        content: editNote.content,
      };
    }
    return { ...DEFAULT_FORM };
  });

  const isPending = createNote.isPending || updateNote.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.purpose.trim()) {
      toast.error("Purpose is required");
      return;
    }
    if (!form.content.trim()) {
      toast.error("Content is required");
      return;
    }
    if (form.subject === "Custom" && !form.customSubject.trim()) {
      toast.error("Custom subject name is required");
      return;
    }

    const subject = buildSubjectType(form);
    try {
      if (editId) {
        await updateNote.mutateAsync({
          id: editId,
          subject,
          purpose: form.purpose,
          content: form.content,
        });
        toast.success("Note updated!");
      } else {
        await createNote.mutateAsync({
          id: crypto.randomUUID(),
          subject,
          purpose: form.purpose,
          content: form.content,
        });
        toast.success("Note created!");
      }
      onClose();
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className="sm:max-w-lg bg-card border-border"
        data-ocid="note.dialog"
      >
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="font-display text-lg text-foreground">
              {editId ? "Edit Note" : "New Note"}
            </DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 -mr-2"
              onClick={onClose}
              data-ocid="note.close_button"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div className="flex flex-col gap-1.5">
            <Label className="text-sm text-muted-foreground">Subject</Label>
            <Select
              value={form.subject}
              onValueChange={(v) => setForm((f) => ({ ...f, subject: v }))}
            >
              <SelectTrigger
                data-ocid="note.subject.select"
                className="bg-input border-border"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                <SelectItem value="DataStructures">Data Structures</SelectItem>
                <SelectItem value="AI">Artificial Intelligence</SelectItem>
                <SelectItem value="DBMS">DBMS</SelectItem>
                <SelectItem value="Custom">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {form.subject === "Custom" && (
            <div className="flex flex-col gap-1.5">
              <Label className="text-sm text-muted-foreground">
                Custom Subject Name
              </Label>
              <Input
                placeholder="e.g. Operating Systems"
                value={form.customSubject}
                onChange={(e) =>
                  setForm((f) => ({ ...f, customSubject: e.target.value }))
                }
                className="bg-input border-border"
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label className="text-sm text-muted-foreground">
              Purpose / Title
            </Label>
            <Input
              placeholder="What is this note about?"
              value={form.purpose}
              onChange={(e) =>
                setForm((f) => ({ ...f, purpose: e.target.value }))
              }
              data-ocid="note.purpose.input"
              className="bg-input border-border"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-sm text-muted-foreground">Content</Label>
            <Textarea
              placeholder="Write your notes here..."
              value={form.content}
              onChange={(e) =>
                setForm((f) => ({ ...f, content: e.target.value }))
              }
              data-ocid="note.content.textarea"
              className="bg-input border-border min-h-[140px] resize-none font-mono text-sm"
            />
          </div>

          <Button
            type="submit"
            disabled={isPending}
            className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
            data-ocid="note.submit_button"
          >
            {isPending ? (
              <span className="flex items-center gap-2">
                <span className="animate-spin h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full" />
                Saving...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Save className="w-4 h-4" />
                {editId ? "Update Note" : "Create Note"}
              </span>
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const SAMPLE_NOTES: NoteWithId[] = [
  {
    id: "sample-1",
    subject: { __kind__: "DataStructures", DataStructures: null },
    purpose: "Binary Search Tree Operations",
    content:
      "BST maintains the property: left child < parent < right child. Operations: Insert O(h), Search O(h), Delete O(h). Balanced BST (AVL/Red-Black) guarantees h = O(log n). Inorder traversal gives sorted output.",
    timestamp: BigInt(Date.now()) * 1_000_000n,
  },
  {
    id: "sample-2",
    subject: { __kind__: "AI", AI: null },
    purpose: "Neural Network Backpropagation",
    content:
      "Backpropagation uses chain rule to compute gradients. Forward pass: compute activations layer by layer. Backward pass: propagate error gradients from output to input. Update weights using gradient descent: W = W - α∇L.",
    timestamp: BigInt(Date.now() - 3600000) * 1_000_000n,
  },
  {
    id: "sample-3",
    subject: { __kind__: "DBMS", DBMS: null },
    purpose: "ACID Properties in Transactions",
    content:
      "Atomicity: all-or-nothing. Consistency: DB moves from valid state to valid state. Isolation: concurrent transactions appear serial. Durability: committed transactions survive failures. Achieved via logging, locking, and MVCC.",
    timestamp: BigInt(Date.now() - 7200000) * 1_000_000n,
  },
  {
    id: "sample-4",
    subject: { __kind__: "AI", AI: null },
    purpose: "Transformer Architecture — Attention Mechanism",
    content:
      "Self-attention: Q, K, V matrices derived from input. Attention(Q,K,V) = softmax(QK^T/√d_k)V. Multi-head attention runs h parallel attention functions. Positional encoding added to preserve sequence order.",
    timestamp: BigInt(Date.now() - 86400000) * 1_000_000n,
  },
  {
    id: "sample-5",
    subject: { __kind__: "DataStructures", DataStructures: null },
    purpose: "Graph Traversal: BFS vs DFS",
    content:
      "BFS uses queue, explores level by level. Time O(V+E), Space O(V). Best for shortest path (unweighted). DFS uses stack/recursion, explores depth first. Time O(V+E), Space O(V). Best for cycle detection, topological sort.",
    timestamp: BigInt(Date.now() - 172800000) * 1_000_000n,
  },
  {
    id: "sample-6",
    subject: { __kind__: "Custom", Custom: "Operating Systems" },
    purpose: "Process Scheduling Algorithms",
    content:
      "FCFS: simple but convoy effect. SJF: optimal average wait time but requires burst time knowledge. Round Robin: preemptive, time quantum based. Priority Scheduling: starvation issue, solved by aging. MLFQ combines multiple queues.",
    timestamp: BigInt(Date.now() - 259200000) * 1_000_000n,
  },
];

const FILTERS: SubjectFilter[] = [
  "All",
  "DataStructures",
  "AI",
  "DBMS",
  "Custom",
];

function AppContent() {
  const { data: backendNotes, isLoading } = useGetAllNotes();
  const deleteNote = useDeleteNote();

  const [filter, setFilter] = useState<SubjectFilter>("All");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editNote, setEditNote] = useState<NoteWithId | null>(null);
  const [search, setSearch] = useState("");

  // Use backend notes if available, otherwise sample notes
  const allNotes: NoteWithId[] = useMemo(() => {
    if (backendNotes && backendNotes.length > 0) {
      return backendNotes.map((n, i) => ({ ...n, id: `note-${i}` }));
    }
    return SAMPLE_NOTES;
  }, [backendNotes]);

  const filtered = useMemo(() => {
    return allNotes.filter((n) => {
      const matchesFilter = subjectMatchesFilter(n.subject, filter);
      const matchesSearch =
        !search ||
        n.purpose.toLowerCase().includes(search.toLowerCase()) ||
        n.content.toLowerCase().includes(search.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [allNotes, filter, search]);

  const handleDelete = async (note: NoteWithId) => {
    try {
      await deleteNote.mutateAsync(note.id);
      toast.success("Note deleted");
    } catch {
      toast.error("Failed to delete note");
    }
  };

  const openEdit = (note: NoteWithId) => {
    setEditNote(note);
    setDialogOpen(true);
  };

  const openNew = () => {
    setEditNote(null);
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditNote(null);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="relative overflow-hidden border-b border-border">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "url('/assets/generated/anand-hero-bg.dim_1200x200.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="relative z-10 max-w-screen-xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl text-foreground tracking-tight">
                Anand Creator
              </h1>
              <p className="text-xs text-muted-foreground">
                Your personal study notebook
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Profile picture */}
            <div className="flex items-center gap-2">
              <img
                src="/assets/uploads/17734180087133846782168039927796-1.jpg"
                alt="Anand"
                className="w-10 h-10 rounded-full object-cover border-2 border-primary/40 shadow"
              />
              <span className="hidden sm:block text-sm font-medium text-foreground">
                Anand
              </span>
            </div>
            <Button
              onClick={openNew}
              className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold gap-2"
              data-ocid="note.add_button"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Note</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex max-w-screen-xl w-full mx-auto">
        {/* Sidebar */}
        <aside className="w-56 shrink-0 border-r border-border p-4 hidden md:flex flex-col gap-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest px-2 mb-2">
            Subjects
          </p>
          {FILTERS.map((f) => (
            <button
              type="button"
              key={f}
              data-ocid="nav.subject.tab"
              onClick={() => setFilter(f)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors w-full text-left ${
                filter === f
                  ? "bg-primary/15 text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              {SUBJECT_ICONS[f]}
              <span>{SUBJECT_LABELS[f]}</span>
              {f !== "All" && (
                <span className="ml-auto text-xs text-muted-foreground">
                  {
                    allNotes.filter((n) => subjectMatchesFilter(n.subject, f))
                      .length
                  }
                </span>
              )}
            </button>
          ))}
        </aside>

        {/* Main */}
        <main className="flex-1 p-6 flex flex-col gap-6">
          {/* Mobile filter tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1 md:hidden">
            {FILTERS.map((f) => (
              <button
                type="button"
                key={f}
                data-ocid="nav.subject.tab"
                onClick={() => setFilter(f)}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  filter === f
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {SUBJECT_ICONS[f]}
                {SUBJECT_LABELS[f]}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-ocid="note.search_input"
              className="pl-9 bg-input border-border"
            />
          </div>

          {/* Notes grid */}
          {isLoading ? (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
              data-ocid="note.loading_state"
            >
              {["s1", "s2", "s3", "s4", "s5", "s6"].map((sk) => (
                <div
                  key={sk}
                  className="bg-card border border-border rounded-lg p-5 flex flex-col gap-3"
                >
                  <div className="flex justify-between">
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                  <Skeleton className="h-3 w-1/3" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 flex flex-col items-center justify-center py-20 gap-4"
              data-ocid="note.empty_state"
            >
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
                <FileText className="w-8 h-8 text-muted-foreground" />
              </div>
              <div className="text-center">
                <h3 className="font-display font-semibold text-foreground">
                  No notes found
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {search
                    ? "Try a different search term"
                    : "Create your first note to get started"}
                </p>
              </div>
              {!search && (
                <Button
                  onClick={openNew}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
                  data-ocid="note.add_button"
                >
                  <Plus className="w-4 h-4" /> New Note
                </Button>
              )}
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <AnimatePresence mode="popLayout">
                {filtered.map((note, i) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    index={i}
                    onEdit={() => openEdit(note)}
                    onDelete={() => handleDelete(note)}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-border py-4 px-6">
        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()}. Built with ❤️ using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            caffeine.ai
          </a>
        </p>
      </footer>

      {/* Note form dialog */}
      <NoteFormDialog
        open={dialogOpen}
        onClose={closeDialog}
        editNote={editNote}
        editId={editNote?.id ?? null}
      />

      <Toaster richColors position="top-right" />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  );
}
