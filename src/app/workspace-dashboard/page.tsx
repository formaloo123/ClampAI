"use client";

import { useSession, signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useEffect, useCallback, useRef } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

type ToolType =
  | "gmail"
  | "calendar"
  | "tasks"
  | "meet"
  | "drive"
  | "docs"
  | "sheets"
  | "slides"
  | "contacts";

interface WidgetCard {
  id: string;
  tool: ToolType;
  order: number;
}

interface EmailItem {
  id: string;
  threadId?: string;
  subject: string;
  from: string;
  snippet: string;
  date: string;
  unread: boolean;
}

interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  location?: string;
  attendees?: number;
  description?: string;
}

interface TaskItem {
  id: string;
  title: string;
  due?: string;
  completed: boolean;
  notes?: string;
}

interface MeetingItem {
  id: string;
  title: string;
  time: string;
  link: string;
  participants: number;
}

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  webViewLink: string;
  size?: string;
}

interface DocItem {
  id: string;
  name: string;
  modifiedTime: string;
  webViewLink: string;
}

interface SheetItem {
  id: string;
  name: string;
  modifiedTime: string;
  webViewLink: string;
}

interface SlideItem {
  id: string;
  name: string;
  modifiedTime: string;
  webViewLink: string;
}

interface ContactItem {
  id: string;
  name: string;
  email: string;
  photo: string;
  organization: string;
  jobTitle: string;
}

interface ToolData {
  connected: boolean;
  emails?: EmailItem[];
  events?: CalendarEvent[];
  tasks?: TaskItem[];
  listId?: string;
  meetings?: MeetingItem[];
  files?: DriveFile[];
  documents?: DocItem[];
  spreadsheets?: SheetItem[];
  presentations?: SlideItem[];
  contacts?: ContactItem[];
}

// ─── Tool Config ─────────────────────────────────────────────────────────────

const TOOLS: {
  type: ToolType;
  label: string;
  color: string;
  icon: string;
  description: string;
}[] = [
  {
    type: "gmail",
    label: "Gmail",
    color: "#EA4335",
    icon: "M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z",
    description: "Read, send, reply, and manage emails",
  },
  {
    type: "calendar",
    label: "Calendar",
    color: "#4285F4",
    icon: "M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z",
    description: "View and create calendar events",
  },
  {
    type: "tasks",
    label: "Tasks",
    color: "#4285F4",
    icon: "M22 5.18L10.59 16.6l-4.24-4.24 1.41-1.41 2.83 2.83 10-10L22 5.18zM12 20c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-1.01 3.73-2.64 5.14l1.42 1.42C20.16 17.14 22 14.76 22 12c0-5.52-4.48-10-10-10S2 6.48 2 12s4.48 10 10 10c1.38 0 2.7-.28 3.9-.78l-1.44-1.44c-.78.28-1.61.42-2.46.42z",
    description: "View, create, and complete tasks",
  },
  {
    type: "meet",
    label: "Meet",
    color: "#00832D",
    icon: "M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z",
    description: "View upcoming meetings with links",
  },
  {
    type: "drive",
    label: "Drive",
    color: "#FBBC04",
    icon: "M7.71 3.5L1.15 15l3.43 6 6.55-11.5L7.71 3.5zm1.14 0l6.56 11.5h6.56L15.42 3.5H8.85zm6.56 12.5H1.72l3.42 6h13.7l-3.43-6z",
    description: "Browse and manage Drive files",
  },
  {
    type: "docs",
    label: "Docs",
    color: "#4285F4",
    icon: "M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11zM8 15h8v2H8v-2zm0-4h8v2H8v-2z",
    description: "Access and create Google Docs",
  },
  {
    type: "sheets",
    label: "Sheets",
    color: "#34A853",
    icon: "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 2v3H5V5h14zm-7 5h7v4h-7v-4zM5 10h5v4H5v-4zm0 9v-3h5v3H5zm7 0v-3h7v3h-7z",
    description: "Access and create Spreadsheets",
  },
  {
    type: "slides",
    label: "Slides",
    color: "#FBBC04",
    icon: "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM17 7H7v2h10V7zm-4 4H7v2h6v-2zm4 0h-2v2h2v-2zm-4 4H7v2h6v-2zm4 0h-2v2h2v-2z",
    description: "Access and create Presentations",
  },
  {
    type: "contacts",
    label: "Contacts",
    color: "#4285F4",
    icon: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z",
    description: "View your Google Contacts",
  },
];

// ─── Component ───────────────────────────────────────────────────────────────

export default function WorkspaceDashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [activeWidgets, setActiveWidgets] = useState<WidgetCard[]>([]);
  const [toolData, setToolData] = useState<Record<string, ToolData>>({});
  const [loadingTools, setLoadingTools] = useState<Set<string>>(new Set());
  const [showToolSelector, setShowToolSelector] = useState(false);
  const [draggedWidget, setDraggedWidget] = useState<string | null>(null);
  const [dragOverWidget, setDragOverWidget] = useState<string | null>(null);

  // Modal states
  const [composeEmail, setComposeEmail] = useState(false);
  const [createEvent, setCreateEvent] = useState(false);
  const [createTask, setCreateTask] = useState(false);
  const [createDoc, setCreateDoc] = useState(false);
  const [createSheet, setCreateSheet] = useState(false);
  const [createSlide, setCreateSlide] = useState(false);
  const [readingEmail, setReadingEmail] = useState<string | null>(null);
  const [emailDetail, setEmailDetail] = useState<{
    subject: string;
    from: string;
    to: string;
    date: string;
    body: string;
  } | null>(null);

  // Form states
  const [emailForm, setEmailForm] = useState({ to: "", subject: "", body: "" });
  const [eventForm, setEventForm] = useState({
    summary: "",
    description: "",
    start: "",
    end: "",
    location: "",
  });
  const [taskForm, setTaskForm] = useState({
    title: "",
    notes: "",
    due: "",
  });
  const [docTitle, setDocTitle] = useState("");
  const [sheetTitle, setSheetTitle] = useState("");
  const [slideTitle, setSlideTitle] = useState("");

  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Fetch data for a tool
  const fetchToolData = useCallback(
    async (tool: ToolType) => {
      setLoadingTools((prev) => new Set([...prev, tool]));
      try {
        const res = await fetch("/api/google-workspace", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: tool }),
        });
        const data = await res.json();
        setToolData((prev) => ({ ...prev, [tool]: data }));
      } catch {
        setToolData((prev) => ({
          ...prev,
          [tool]: { connected: false },
        }));
      } finally {
        setLoadingTools((prev) => {
          const next = new Set(prev);
          next.delete(tool);
          return next;
        });
      }
    },
    []
  );

  // Add a tool widget
  const addWidget = useCallback(
    (tool: ToolType) => {
      if (activeWidgets.find((w) => w.tool === tool)) return;
      const newWidget: WidgetCard = {
        id: `${tool}-${Date.now()}`,
        tool,
        order: activeWidgets.length,
      };
      setActiveWidgets((prev) => [...prev, newWidget]);
      fetchToolData(tool);
      setShowToolSelector(false);
    },
    [activeWidgets, fetchToolData]
  );

  // Remove a widget
  const removeWidget = useCallback((id: string) => {
    setActiveWidgets((prev) => prev.filter((w) => w.id !== id));
  }, []);

  // Drag and drop handlers
  const handleDragStart = useCallback((widgetId: string) => {
    setDraggedWidget(widgetId);
  }, []);

  const handleDragOver = useCallback(
    (e: React.DragEvent, widgetId: string) => {
      e.preventDefault();
      if (draggedWidget && draggedWidget !== widgetId) {
        setDragOverWidget(widgetId);
      }
    },
    [draggedWidget]
  );

  const handleDrop = useCallback(
    (targetId: string) => {
      if (!draggedWidget || draggedWidget === targetId) return;
      setActiveWidgets((prev) => {
        const items = [...prev];
        const dragIdx = items.findIndex((w) => w.id === draggedWidget);
        const dropIdx = items.findIndex((w) => w.id === targetId);
        if (dragIdx === -1 || dropIdx === -1) return prev;
        const [dragged] = items.splice(dragIdx, 1);
        items.splice(dropIdx, 0, dragged);
        return items.map((w, i) => ({ ...w, order: i }));
      });
      setDraggedWidget(null);
      setDragOverWidget(null);
    },
    [draggedWidget]
  );

  const handleDragEnd = useCallback(() => {
    setDraggedWidget(null);
    setDragOverWidget(null);
  }, []);

  // ─── Actions ─────────────────────────────────────────────────────────

  const sendEmail = async () => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/google-workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "gmail",
          action: "send",
          payload: emailForm,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Email sent successfully!", "success");
        setComposeEmail(false);
        setEmailForm({ to: "", subject: "", body: "" });
        fetchToolData("gmail");
      } else {
        showToast("Failed to send email", "error");
      }
    } catch {
      showToast("Error sending email", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const readEmail = async (messageId: string) => {
    setReadingEmail(messageId);
    try {
      const res = await fetch("/api/google-workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "gmail",
          action: "read",
          payload: { messageId },
        }),
      });
      const data = await res.json();
      if (data.message) {
        setEmailDetail(data.message);
        // Mark as read
        await fetch("/api/google-workspace", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "gmail",
            action: "markRead",
            payload: { messageId },
          }),
        });
      }
    } catch {
      showToast("Failed to load email", "error");
    }
  };

  const trashEmail = async (messageId: string) => {
    try {
      await fetch("/api/google-workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "gmail",
          action: "trash",
          payload: { messageId },
        }),
      });
      showToast("Email moved to trash", "success");
      fetchToolData("gmail");
    } catch {
      showToast("Failed to trash email", "error");
    }
  };

  const handleCreateEvent = async () => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/google-workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "calendar",
          action: "create",
          payload: eventForm,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Event created!", "success");
        setCreateEvent(false);
        setEventForm({ summary: "", description: "", start: "", end: "", location: "" });
        fetchToolData("calendar");
      } else {
        showToast("Failed to create event", "error");
      }
    } catch {
      showToast("Error creating event", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateTask = async () => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/google-workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "tasks",
          action: "create",
          payload: taskForm,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Task created!", "success");
        setCreateTask(false);
        setTaskForm({ title: "", notes: "", due: "" });
        fetchToolData("tasks");
      } else {
        showToast("Failed to create task", "error");
      }
    } catch {
      showToast("Error creating task", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const completeTask = async (taskId: string) => {
    try {
      const listId = toolData.tasks?.listId;
      await fetch("/api/google-workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "tasks",
          action: "complete",
          payload: { taskId, listId },
        }),
      });
      showToast("Task completed!", "success");
      fetchToolData("tasks");
    } catch {
      showToast("Failed to complete task", "error");
    }
  };

  const handleCreateDoc = async () => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/google-workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "docs",
          action: "create",
          payload: { title: docTitle },
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Document created!", "success");
        setCreateDoc(false);
        setDocTitle("");
        fetchToolData("docs");
      } else {
        showToast("Failed to create document", "error");
      }
    } catch {
      showToast("Error creating document", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateSheet = async () => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/google-workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "sheets",
          action: "create",
          payload: { title: sheetTitle },
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Spreadsheet created!", "success");
        setCreateSheet(false);
        setSheetTitle("");
        fetchToolData("sheets");
      } else {
        showToast("Failed to create spreadsheet", "error");
      }
    } catch {
      showToast("Error creating spreadsheet", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateSlide = async () => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/google-workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "slides",
          action: "create",
          payload: { title: slideTitle },
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Presentation created!", "success");
        setCreateSlide(false);
        setSlideTitle("");
        fetchToolData("slides");
      } else {
        showToast("Failed to create presentation", "error");
      }
    } catch {
      showToast("Error creating presentation", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // ─── Loading State ─────────────────────────────────────────────────

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-[#F2EFEA] flex items-center justify-center">
        <div className="relative inline-flex text-[#C48C56]">
          <svg className="w-8 h-8 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" opacity="0.3" />
            <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    );
  }

  // ─── Not Authenticated ──────────────────────────────────────────────

  if (!session) {
    return (
      <div className="min-h-screen bg-[#F2EFEA] flex items-center justify-center">
        <div className="text-center max-w-md px-6">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-[#2F5D50]/10 flex items-center justify-center">
            <svg className="w-8 h-8 text-[#2F5D50]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
          </div>
          <h1
            className="text-3xl font-light tracking-tight text-[#181512] mb-3"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Workspace Dashboard
          </h1>
          <p
            className="text-[#7a7268] text-sm font-light mb-8"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Connect your Google account to access all your workspace tools in one unified dashboard.
          </p>
          <button
            onClick={() => signIn("google", { callbackUrl: "/workspace-dashboard" })}
            className="inline-flex items-center gap-3 bg-[#2C2824] text-[#F2EFEA] px-8 py-4 rounded-full text-base font-medium transition-all hover:scale-105 hover:bg-[#2F5D50] cursor-pointer"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
              <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Sign in with Google
          </button>
          <button
            onClick={() => router.push("/")}
            className="block mx-auto mt-4 text-sm text-[#7a7268] hover:text-[#2F5D50] transition-colors"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  // ─── Authenticated Dashboard ────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#F2EFEA]" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-[100] px-5 py-3 rounded-xl text-sm font-medium shadow-lg transition-all ${
            toast.type === "success"
              ? "bg-[#2F5D50] text-white"
              : "bg-[#EA4335] text-white"
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#F2EFEA]/80 backdrop-blur-xl border-b border-[#d9d1c5]">
        <div className="max-w-[1400px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push("/")}
              className="p-2 rounded-lg hover:bg-[#d9d1c5]/50 transition-colors"
            >
              <svg className="w-5 h-5 text-[#181512]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M19 12H5M12 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <div>
              <h1 className="text-xl font-medium tracking-tight text-[#181512]">
                Workspace Dashboard
              </h1>
              <p className="text-xs text-[#7a7268] font-light">
                {session.user?.email}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowToolSelector(true)}
              className="inline-flex items-center gap-2 bg-[#2F5D50] text-white px-5 py-2.5 rounded-full text-sm font-medium hover:bg-[#264a40] transition-all hover:scale-105"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
              Add Widget
            </button>
            {session.user?.image && (
              <img
                src={session.user.image}
                alt="Profile"
                className="w-9 h-9 rounded-full border-2 border-[#d9d1c5]"
              />
            )}
          </div>
        </div>
      </header>

      {/* Dashboard Content */}
      <main className="max-w-[1400px] mx-auto px-6 py-8">
        {activeWidgets.length === 0 ? (
          <div className="text-center py-32">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-[#2F5D50]/10 flex items-center justify-center">
              <svg className="w-10 h-10 text-[#2F5D50]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
            </div>
            <h2 className="text-2xl font-light tracking-tight text-[#181512] mb-3">
              Your workspace is empty
            </h2>
            <p className="text-[#7a7268] text-sm font-light mb-8 max-w-md mx-auto">
              Start by adding Google Workspace tools. Each tool becomes a draggable widget card you can rearrange.
            </p>
            <button
              onClick={() => setShowToolSelector(true)}
              className="inline-flex items-center gap-2 bg-[#2C2824] text-[#F2EFEA] px-8 py-4 rounded-full text-base font-medium transition-all hover:scale-105 hover:bg-[#2F5D50]"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
              Add Your First Widget
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {activeWidgets.map((widget) => (
              <div
                key={widget.id}
                draggable
                onDragStart={() => handleDragStart(widget.id)}
                onDragOver={(e) => handleDragOver(e, widget.id)}
                onDrop={() => handleDrop(widget.id)}
                onDragEnd={handleDragEnd}
                className={`transition-all duration-200 ${
                  draggedWidget === widget.id ? "opacity-50 scale-95" : ""
                } ${
                  dragOverWidget === widget.id
                    ? "ring-2 ring-[#2F5D50] ring-offset-2 ring-offset-[#F2EFEA] rounded-2xl"
                    : ""
                }`}
              >
                <WidgetCardComponent
                  widget={widget}
                  data={toolData[widget.tool]}
                  loading={loadingTools.has(widget.tool)}
                  onRemove={() => removeWidget(widget.id)}
                  onRefresh={() => fetchToolData(widget.tool)}
                  onCompose={() => setComposeEmail(true)}
                  onCreateEvent={() => setCreateEvent(true)}
                  onCreateTask={() => setCreateTask(true)}
                  onCreateDoc={() => setCreateDoc(true)}
                  onCreateSheet={() => setCreateSheet(true)}
                  onCreateSlide={() => setCreateSlide(true)}
                  onReadEmail={readEmail}
                  onTrashEmail={trashEmail}
                  onCompleteTask={completeTask}
                />
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Tool Selector Modal */}
      {showToolSelector && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setShowToolSelector(false)}>
          <div
            className="bg-[#F2EFEA] rounded-2xl shadow-2xl w-full max-w-2xl mx-4 max-h-[80vh] overflow-y-auto border border-[#d9d1c5]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-[#d9d1c5] flex items-center justify-between">
              <div>
                <h2 className="text-xl font-medium tracking-tight text-[#181512]">Add a Widget</h2>
                <p className="text-xs text-[#7a7268] mt-1">Choose a Google Workspace tool to add to your dashboard</p>
              </div>
              <button onClick={() => setShowToolSelector(false)} className="p-2 rounded-lg hover:bg-[#d9d1c5]/50 transition-colors">
                <svg className="w-5 h-5 text-[#181512]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {TOOLS.map((tool) => {
                const isAdded = activeWidgets.some((w) => w.tool === tool.type);
                return (
                  <button
                    key={tool.type}
                    onClick={() => !isAdded && addWidget(tool.type)}
                    disabled={isAdded}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      isAdded
                        ? "border-[#d9d1c5] opacity-50 cursor-not-allowed"
                        : "border-[#d9d1c5] hover:border-[#2F5D50] hover:shadow-md cursor-pointer"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: `${tool.color}15` }}
                      >
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill={tool.color}>
                          <path d={tool.icon} />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-[#181512]">{tool.label}</p>
                          {isAdded && (
                            <span className="text-[9px] uppercase tracking-wider text-[#2F5D50] bg-[#2F5D50]/10 px-2 py-0.5 rounded-full">
                              Added
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#7a7268] mt-0.5">{tool.description}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Compose Email Modal */}
      {composeEmail && (
        <ModalWrapper onClose={() => setComposeEmail(false)} title="Compose Email">
          <div className="space-y-4">
            <div>
              <label className="text-xs text-[#7a7268] mb-1 block">To</label>
              <input
                type="email"
                value={emailForm.to}
                onChange={(e) => setEmailForm((p) => ({ ...p, to: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#d9d1c5] text-sm text-[#181512] outline-none focus:border-[#2F5D50] transition-colors"
                placeholder="recipient@example.com"
              />
            </div>
            <div>
              <label className="text-xs text-[#7a7268] mb-1 block">Subject</label>
              <input
                type="text"
                value={emailForm.subject}
                onChange={(e) => setEmailForm((p) => ({ ...p, subject: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#d9d1c5] text-sm text-[#181512] outline-none focus:border-[#2F5D50] transition-colors"
                placeholder="Email subject"
              />
            </div>
            <div>
              <label className="text-xs text-[#7a7268] mb-1 block">Body</label>
              <textarea
                value={emailForm.body}
                onChange={(e) => setEmailForm((p) => ({ ...p, body: e.target.value }))}
                rows={6}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#d9d1c5] text-sm text-[#181512] outline-none focus:border-[#2F5D50] transition-colors resize-none"
                placeholder="Write your email..."
              />
            </div>
            <button
              onClick={sendEmail}
              disabled={actionLoading || !emailForm.to || !emailForm.subject}
              className="w-full py-3 rounded-xl bg-[#EA4335] text-white font-medium text-sm hover:bg-[#d33426] transition-colors disabled:opacity-50"
            >
              {actionLoading ? "Sending..." : "Send Email"}
            </button>
          </div>
        </ModalWrapper>
      )}

      {/* Read Email Modal */}
      {readingEmail && emailDetail && (
        <ModalWrapper onClose={() => { setReadingEmail(null); setEmailDetail(null); }} title={emailDetail.subject}>
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-[#7a7268]">
              <span className="font-medium text-[#181512]">From:</span> {emailDetail.from}
            </div>
            <div className="flex items-center gap-2 text-xs text-[#7a7268]">
              <span className="font-medium text-[#181512]">To:</span> {emailDetail.to}
            </div>
            <div className="flex items-center gap-2 text-xs text-[#7a7268]">
              <span className="font-medium text-[#181512]">Date:</span> {emailDetail.date}
            </div>
            <div className="border-t border-[#d9d1c5] pt-4 mt-4">
              <div className="text-sm text-[#181512] whitespace-pre-wrap leading-relaxed max-h-[400px] overflow-y-auto">
                {emailDetail.body || "(No content)"}
              </div>
            </div>
          </div>
        </ModalWrapper>
      )}

      {/* Create Event Modal */}
      {createEvent && (
        <ModalWrapper onClose={() => setCreateEvent(false)} title="Create Event">
          <div className="space-y-4">
            <div>
              <label className="text-xs text-[#7a7268] mb-1 block">Title</label>
              <input
                type="text"
                value={eventForm.summary}
                onChange={(e) => setEventForm((p) => ({ ...p, summary: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#d9d1c5] text-sm text-[#181512] outline-none focus:border-[#2F5D50] transition-colors"
                placeholder="Meeting title"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-[#7a7268] mb-1 block">Start</label>
                <input
                  type="datetime-local"
                  value={eventForm.start}
                  onChange={(e) => setEventForm((p) => ({ ...p, start: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#d9d1c5] text-sm text-[#181512] outline-none focus:border-[#2F5D50] transition-colors"
                />
              </div>
              <div>
                <label className="text-xs text-[#7a7268] mb-1 block">End</label>
                <input
                  type="datetime-local"
                  value={eventForm.end}
                  onChange={(e) => setEventForm((p) => ({ ...p, end: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#d9d1c5] text-sm text-[#181512] outline-none focus:border-[#2F5D50] transition-colors"
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-[#7a7268] mb-1 block">Location (optional)</label>
              <input
                type="text"
                value={eventForm.location}
                onChange={(e) => setEventForm((p) => ({ ...p, location: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#d9d1c5] text-sm text-[#181512] outline-none focus:border-[#2F5D50] transition-colors"
                placeholder="Location"
              />
            </div>
            <div>
              <label className="text-xs text-[#7a7268] mb-1 block">Description (optional)</label>
              <textarea
                value={eventForm.description}
                onChange={(e) => setEventForm((p) => ({ ...p, description: e.target.value }))}
                rows={3}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#d9d1c5] text-sm text-[#181512] outline-none focus:border-[#2F5D50] transition-colors resize-none"
                placeholder="Event description"
              />
            </div>
            <button
              onClick={handleCreateEvent}
              disabled={actionLoading || !eventForm.summary || !eventForm.start || !eventForm.end}
              className="w-full py-3 rounded-xl bg-[#4285F4] text-white font-medium text-sm hover:bg-[#3b78e7] transition-colors disabled:opacity-50"
            >
              {actionLoading ? "Creating..." : "Create Event"}
            </button>
          </div>
        </ModalWrapper>
      )}

      {/* Create Task Modal */}
      {createTask && (
        <ModalWrapper onClose={() => setCreateTask(false)} title="Create Task">
          <div className="space-y-4">
            <div>
              <label className="text-xs text-[#7a7268] mb-1 block">Title</label>
              <input
                type="text"
                value={taskForm.title}
                onChange={(e) => setTaskForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#d9d1c5] text-sm text-[#181512] outline-none focus:border-[#2F5D50] transition-colors"
                placeholder="Task title"
              />
            </div>
            <div>
              <label className="text-xs text-[#7a7268] mb-1 block">Due Date (optional)</label>
              <input
                type="date"
                value={taskForm.due}
                onChange={(e) => setTaskForm((p) => ({ ...p, due: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#d9d1c5] text-sm text-[#181512] outline-none focus:border-[#2F5D50] transition-colors"
              />
            </div>
            <div>
              <label className="text-xs text-[#7a7268] mb-1 block">Notes (optional)</label>
              <textarea
                value={taskForm.notes}
                onChange={(e) => setTaskForm((p) => ({ ...p, notes: e.target.value }))}
                rows={3}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#d9d1c5] text-sm text-[#181512] outline-none focus:border-[#2F5D50] transition-colors resize-none"
                placeholder="Additional notes"
              />
            </div>
            <button
              onClick={handleCreateTask}
              disabled={actionLoading || !taskForm.title}
              className="w-full py-3 rounded-xl bg-[#4285F4] text-white font-medium text-sm hover:bg-[#3b78e7] transition-colors disabled:opacity-50"
            >
              {actionLoading ? "Creating..." : "Create Task"}
            </button>
          </div>
        </ModalWrapper>
      )}

      {/* Create Doc Modal */}
      {createDoc && (
        <ModalWrapper onClose={() => setCreateDoc(false)} title="Create Google Doc">
          <div className="space-y-4">
            <div>
              <label className="text-xs text-[#7a7268] mb-1 block">Document Title</label>
              <input
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#d9d1c5] text-sm text-[#181512] outline-none focus:border-[#2F5D50] transition-colors"
                placeholder="Untitled Document"
              />
            </div>
            <button
              onClick={handleCreateDoc}
              disabled={actionLoading || !docTitle}
              className="w-full py-3 rounded-xl bg-[#4285F4] text-white font-medium text-sm hover:bg-[#3b78e7] transition-colors disabled:opacity-50"
            >
              {actionLoading ? "Creating..." : "Create Document"}
            </button>
          </div>
        </ModalWrapper>
      )}

      {/* Create Sheet Modal */}
      {createSheet && (
        <ModalWrapper onClose={() => setCreateSheet(false)} title="Create Spreadsheet">
          <div className="space-y-4">
            <div>
              <label className="text-xs text-[#7a7268] mb-1 block">Spreadsheet Title</label>
              <input
                type="text"
                value={sheetTitle}
                onChange={(e) => setSheetTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#d9d1c5] text-sm text-[#181512] outline-none focus:border-[#2F5D50] transition-colors"
                placeholder="Untitled Spreadsheet"
              />
            </div>
            <button
              onClick={handleCreateSheet}
              disabled={actionLoading || !sheetTitle}
              className="w-full py-3 rounded-xl bg-[#34A853] text-white font-medium text-sm hover:bg-[#2d9249] transition-colors disabled:opacity-50"
            >
              {actionLoading ? "Creating..." : "Create Spreadsheet"}
            </button>
          </div>
        </ModalWrapper>
      )}

      {/* Create Slide Modal */}
      {createSlide && (
        <ModalWrapper onClose={() => setCreateSlide(false)} title="Create Presentation">
          <div className="space-y-4">
            <div>
              <label className="text-xs text-[#7a7268] mb-1 block">Presentation Title</label>
              <input
                type="text"
                value={slideTitle}
                onChange={(e) => setSlideTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#d9d1c5] text-sm text-[#181512] outline-none focus:border-[#2F5D50] transition-colors"
                placeholder="Untitled Presentation"
              />
            </div>
            <button
              onClick={handleCreateSlide}
              disabled={actionLoading || !slideTitle}
              className="w-full py-3 rounded-xl bg-[#FBBC04] text-[#181512] font-medium text-sm hover:bg-[#e5ab00] transition-colors disabled:opacity-50"
            >
              {actionLoading ? "Creating..." : "Create Presentation"}
            </button>
          </div>
        </ModalWrapper>
      )}
    </div>
  );
}

// ─── Modal Wrapper ───────────────────────────────────────────────────────────

function ModalWrapper({
  children,
  onClose,
  title,
}: {
  children: React.ReactNode;
  onClose: () => void;
  title: string;
}) {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-[#F2EFEA] rounded-2xl shadow-2xl w-full max-w-lg mx-4 border border-[#d9d1c5]"
        onClick={(e) => e.stopPropagation()}
        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
      >
        <div className="p-5 border-b border-[#d9d1c5] flex items-center justify-between">
          <h3 className="text-lg font-medium tracking-tight text-[#181512] truncate">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#d9d1c5]/50 transition-colors flex-shrink-0">
            <svg className="w-5 h-5 text-[#181512]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

// ─── Widget Card Component ───────────────────────────────────────────────────

function WidgetCardComponent({
  widget,
  data,
  loading,
  onRemove,
  onRefresh,
  onCompose,
  onCreateEvent,
  onCreateTask,
  onCreateDoc,
  onCreateSheet,
  onCreateSlide,
  onReadEmail,
  onTrashEmail,
  onCompleteTask,
}: {
  widget: WidgetCard;
  data?: ToolData;
  loading: boolean;
  onRemove: () => void;
  onRefresh: () => void;
  onCompose: () => void;
  onCreateEvent: () => void;
  onCreateTask: () => void;
  onCreateDoc: () => void;
  onCreateSheet: () => void;
  onCreateSlide: () => void;
  onReadEmail: (id: string) => void;
  onTrashEmail: (id: string) => void;
  onCompleteTask: (id: string) => void;
}) {
  const tool = TOOLS.find((t) => t.type === widget.tool)!;

  const getCreateAction = () => {
    switch (widget.tool) {
      case "gmail":
        return { label: "Compose", action: onCompose };
      case "calendar":
        return { label: "New Event", action: onCreateEvent };
      case "tasks":
        return { label: "New Task", action: onCreateTask };
      case "docs":
        return { label: "New Doc", action: onCreateDoc };
      case "sheets":
        return { label: "New Sheet", action: onCreateSheet };
      case "slides":
        return { label: "New Slides", action: onCreateSlide };
      default:
        return null;
    }
  };

  const createAction = getCreateAction();

  return (
    <div className="bg-white rounded-2xl border border-[#d9d1c5] shadow-sm hover:shadow-md transition-all overflow-hidden cursor-grab active:cursor-grabbing">
      {/* Widget Header */}
      <div className="px-5 py-3.5 border-b border-[#d9d1c5]/50 flex items-center gap-3">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: `${tool.color}15` }}
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill={tool.color}>
            <path d={tool.icon} />
          </svg>
        </div>
        <span className="text-sm font-medium text-[#181512] flex-1">{tool.label}</span>
        {data?.connected && (
          <div className="w-2 h-2 rounded-full bg-[#34A853] flex-shrink-0" title="Connected" />
        )}
        <div className="flex items-center gap-1">
          {createAction && (
            <button
              onClick={createAction.action}
              className="p-1.5 rounded-lg text-[#7a7268] hover:text-[#2F5D50] hover:bg-[#2F5D50]/10 transition-colors"
              title={createAction.label}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
            </button>
          )}
          <button
            onClick={onRefresh}
            className="p-1.5 rounded-lg text-[#7a7268] hover:text-[#2F5D50] hover:bg-[#2F5D50]/10 transition-colors"
            title="Refresh"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M23 4v6h-6M1 20v-6h6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            onClick={onRemove}
            className="p-1.5 rounded-lg text-[#7a7268] hover:text-[#EA4335] hover:bg-[#EA4335]/10 transition-colors"
            title="Remove"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      {/* Widget Content */}
      <div className="max-h-[380px] overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <svg className="w-6 h-6 animate-spin" style={{ color: tool.color }} viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" opacity="0.3" />
              <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        ) : !data || !data.connected ? (
          <div className="py-8 text-center">
            <p className="text-xs text-[#7a7268] mb-3">Could not connect. Try refreshing.</p>
            <button
              onClick={onRefresh}
              className="text-xs font-medium px-4 py-2 rounded-lg transition-colors text-white"
              style={{ backgroundColor: tool.color }}
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* Gmail */}
            {widget.tool === "gmail" &&
              data.emails?.map((email) => (
                <div
                  key={email.id}
                  className={`px-5 py-3 border-b border-[#d9d1c5]/30 hover:bg-[#F2EFEA]/50 transition-colors group ${
                    email.unread ? "bg-[#2F5D50]/[0.03]" : ""
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {email.unread && (
                      <div className="w-2 h-2 rounded-full bg-[#C48C56] mt-1.5 flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0 cursor-pointer" onClick={() => onReadEmail(email.id)}>
                      <p className={`text-xs truncate ${email.unread ? "font-semibold text-[#181512]" : "text-[#181512]/70"}`}>
                        {email.subject}
                      </p>
                      <p className="text-[10px] text-[#7a7268] truncate mt-0.5">{email.from}</p>
                      <p className="text-[10px] text-[#7a7268]/60 truncate">{email.snippet}</p>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                      <button
                        onClick={() => onTrashEmail(email.id)}
                        className="p-1 rounded hover:bg-[#EA4335]/10 text-[#7a7268] hover:text-[#EA4335] transition-colors"
                        title="Delete"
                      >
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    </div>
                    <span className="text-[9px] text-[#7a7268] flex-shrink-0">{email.date}</span>
                  </div>
                </div>
              ))}

            {/* Calendar */}
            {widget.tool === "calendar" &&
              data.events?.map((event) => (
                <div key={event.id} className="px-5 py-3 border-b border-[#d9d1c5]/30 hover:bg-[#F2EFEA]/50 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className="text-center flex-shrink-0 pt-0.5">
                      <div className="text-[10px] font-medium" style={{ color: tool.color }}>
                        {new Date(event.start).toLocaleDateString([], { weekday: "short" })}
                      </div>
                      <div className="text-lg font-light text-[#181512]">
                        {new Date(event.start).getDate()}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[#181512]">{event.title}</p>
                      <p className="text-[10px] text-[#7a7268]">
                        {new Date(event.start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} -{" "}
                        {new Date(event.end).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                      {event.location && (
                        <p className="text-[10px] text-[#C48C56] truncate">{event.location}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}

            {/* Tasks */}
            {widget.tool === "tasks" &&
              data.tasks?.map((task) => (
                <div key={task.id} className="px-5 py-3 border-b border-[#d9d1c5]/30 hover:bg-[#F2EFEA]/50 transition-colors flex items-start gap-2.5">
                  <button
                    onClick={() => !task.completed && onCompleteTask(task.id)}
                    className={`w-4 h-4 rounded-full border-2 flex-shrink-0 mt-0.5 transition-colors ${
                      task.completed
                        ? "bg-[#34A853] border-[#34A853]"
                        : "border-[#d9d1c5] hover:border-[#2F5D50]"
                    }`}
                  >
                    {task.completed && (
                      <svg className="w-2.5 h-2.5 text-white mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs ${task.completed ? "line-through text-[#7a7268]" : "text-[#181512]"}`}>
                      {task.title}
                    </p>
                    {task.due && <p className="text-[10px] text-[#7a7268] mt-0.5">Due: {task.due}</p>}
                  </div>
                </div>
              ))}

            {/* Meet */}
            {widget.tool === "meet" &&
              (data.meetings && data.meetings.length > 0 ? (
                data.meetings.map((meeting) => (
                  <div key={meeting.id} className="px-5 py-3 border-b border-[#d9d1c5]/30 hover:bg-[#F2EFEA]/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium text-[#181512]">{meeting.title}</p>
                        <p className="text-[10px] text-[#7a7268]">{meeting.time}</p>
                      </div>
                      {meeting.link && (
                        <a
                          href={meeting.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg text-[10px] font-medium text-white bg-[#00832D] hover:bg-[#006f26] transition-colors"
                        >
                          Join
                        </a>
                      )}
                    </div>
                    <p className="text-[9px] text-[#7a7268] mt-0.5">{meeting.participants} participants</p>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center">
                  <p className="text-xs text-[#7a7268]">No upcoming meetings today</p>
                </div>
              ))}

            {/* Drive */}
            {widget.tool === "drive" &&
              data.files?.map((file) => (
                <a
                  key={file.id}
                  href={file.webViewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block px-5 py-3 border-b border-[#d9d1c5]/30 hover:bg-[#F2EFEA]/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-[#FBBC04]/10">
                      <DriveIcon mimeType={file.mimeType} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[#181512] truncate">{file.name}</p>
                      <p className="text-[10px] text-[#7a7268]">
                        {new Date(file.modifiedTime).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </a>
              ))}

            {/* Docs */}
            {widget.tool === "docs" &&
              data.documents?.map((doc) => (
                <a
                  key={doc.id}
                  href={doc.webViewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block px-5 py-3 border-b border-[#d9d1c5]/30 hover:bg-[#F2EFEA]/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-[#4285F4]/10">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#4285F4">
                        <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11zM8 15h8v2H8v-2zm0-4h8v2H8v-2z" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[#181512] truncate">{doc.name}</p>
                      <p className="text-[10px] text-[#7a7268]">
                        {new Date(doc.modifiedTime).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </a>
              ))}

            {/* Sheets */}
            {widget.tool === "sheets" &&
              data.spreadsheets?.map((sheet) => (
                <a
                  key={sheet.id}
                  href={sheet.webViewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block px-5 py-3 border-b border-[#d9d1c5]/30 hover:bg-[#F2EFEA]/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-[#34A853]/10">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#34A853">
                        <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 2v3H5V5h14zm-7 5h7v4h-7v-4zM5 10h5v4H5v-4zm0 9v-3h5v3H5zm7 0v-3h7v3h-7z" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[#181512] truncate">{sheet.name}</p>
                      <p className="text-[10px] text-[#7a7268]">
                        {new Date(sheet.modifiedTime).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </a>
              ))}

            {/* Slides */}
            {widget.tool === "slides" &&
              data.presentations?.map((slide) => (
                <a
                  key={slide.id}
                  href={slide.webViewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block px-5 py-3 border-b border-[#d9d1c5]/30 hover:bg-[#F2EFEA]/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-[#FBBC04]/10">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#FBBC04">
                        <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM17 7H7v2h10V7zm-4 4H7v2h6v-2zm4 0h-2v2h2v-2zm-4 4H7v2h6v-2zm4 0h-2v2h2v-2z" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[#181512] truncate">{slide.name}</p>
                      <p className="text-[10px] text-[#7a7268]">
                        {new Date(slide.modifiedTime).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </a>
              ))}

            {/* Contacts */}
            {widget.tool === "contacts" &&
              data.contacts?.map((contact) => (
                <div key={contact.id} className="px-5 py-3 border-b border-[#d9d1c5]/30 hover:bg-[#F2EFEA]/50 transition-colors">
                  <div className="flex items-center gap-3">
                    {contact.photo ? (
                      <img src={contact.photo} alt="" className="w-8 h-8 rounded-full flex-shrink-0" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#4285F4]/10 flex items-center justify-center flex-shrink-0">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#4285F4">
                          <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                        </svg>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[#181512]">{contact.name}</p>
                      {contact.email && (
                        <p className="text-[10px] text-[#7a7268] truncate">{contact.email}</p>
                      )}
                      {contact.organization && (
                        <p className="text-[10px] text-[#C48C56]">{contact.organization}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
          </>
        )}
      </div>
    </div>
  );
}

// ─── Drive Icon Helper ───────────────────────────────────────────────────────

function DriveIcon({ mimeType }: { mimeType: string }) {
  if (mimeType.includes("document") || mimeType.includes("text")) {
    return (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#4285F4">
        <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z" />
      </svg>
    );
  }
  if (mimeType.includes("spreadsheet")) {
    return (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#34A853">
        <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 2v3H5V5h14z" />
      </svg>
    );
  }
  if (mimeType.includes("presentation")) {
    return (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#FBBC04">
        <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z" />
      </svg>
    );
  }
  if (mimeType.includes("image")) {
    return (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#EA4335">
        <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" />
      </svg>
    );
  }
  if (mimeType.includes("folder")) {
    return (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#7a7268">
        <path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
      </svg>
    );
  }
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#7a7268">
      <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z" />
    </svg>
  );
}
