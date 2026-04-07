import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

// Google Workspace integration endpoint
// Handles Gmail, Calendar, Tasks, Meet, Drive, Docs, Sheets, Slides, Contacts
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { type, action, payload } = body;

    // Check if user has Google workspace access token
    const accessToken = (session as { accessToken?: string }).accessToken;

    if (!accessToken) {
      return NextResponse.json({
        connected: false,
        message:
          "Google Workspace not connected. Please reconnect with workspace permissions.",
        type,
      });
    }

    switch (type) {
      case "gmail": {
        return handleGmail(accessToken, action, payload);
      }

      case "calendar": {
        return handleCalendar(accessToken, action, payload);
      }

      case "tasks": {
        return handleTasks(accessToken, action, payload);
      }

      case "meet": {
        return handleMeet(accessToken);
      }

      case "drive": {
        return handleDrive(accessToken, action, payload);
      }

      case "docs": {
        return handleDocs(accessToken, action, payload);
      }

      case "sheets": {
        return handleSheets(accessToken, action, payload);
      }

      case "slides": {
        return handleSlides(accessToken, action, payload);
      }

      case "contacts": {
        return handleContacts(accessToken);
      }

      default:
        return NextResponse.json(
          { error: "Unknown workspace type" },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Google Workspace error:", error);
    return NextResponse.json(
      { error: "Failed to fetch workspace data" },
      { status: 500 }
    );
  }
}

// ─── Gmail ───────────────────────────────────────────────────────────────────

async function handleGmail(
  accessToken: string,
  action?: string,
  payload?: Record<string, unknown>
) {
  switch (action) {
    case "send": {
      const { to, subject, body: emailBody } = payload as {
        to: string;
        subject: string;
        body: string;
      };
      const rawEmail = createRawEmail(to, subject, emailBody);
      const res = await fetch(
        "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ raw: rawEmail }),
        }
      );
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        return NextResponse.json(
          { error: "Failed to send email", details: errData },
          { status: res.status }
        );
      }
      const data = await res.json();
      return NextResponse.json({
        success: true,
        messageId: data.id,
        type: "gmail",
      });
    }

    case "read": {
      const msgId = (payload as { messageId: string })?.messageId;
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msgId}?format=full`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!msgRes.ok)
        return NextResponse.json(
          { error: "Failed to read message" },
          { status: msgRes.status }
        );
      const msgData = await msgRes.json();
      const headers = msgData.payload?.headers || [];
      const subject =
        headers.find((h: { name: string }) => h.name === "Subject")?.value ||
        "(No subject)";
      const from =
        headers.find((h: { name: string }) => h.name === "From")?.value || "";
      const to =
        headers.find((h: { name: string }) => h.name === "To")?.value || "";
      const date =
        headers.find((h: { name: string }) => h.name === "Date")?.value || "";

      // Decode email body
      let bodyText = "";
      if (msgData.payload?.body?.data) {
        bodyText = Buffer.from(msgData.payload.body.data, "base64url").toString(
          "utf-8"
        );
      } else if (msgData.payload?.parts) {
        const textPart = msgData.payload.parts.find(
          (p: { mimeType: string }) => p.mimeType === "text/plain"
        );
        if (textPart?.body?.data) {
          bodyText = Buffer.from(textPart.body.data, "base64url").toString(
            "utf-8"
          );
        }
      }

      return NextResponse.json({
        connected: true,
        type: "gmail",
        message: {
          id: msgId,
          subject,
          from,
          to,
          date,
          body: bodyText,
          snippet: msgData.snippet,
          labelIds: msgData.labelIds,
        },
      });
    }

    case "trash": {
      const trashMsgId = (payload as { messageId: string })?.messageId;
      const trashRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${trashMsgId}/trash`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (!trashRes.ok)
        return NextResponse.json(
          { error: "Failed to trash message" },
          { status: trashRes.status }
        );
      return NextResponse.json({ success: true, type: "gmail" });
    }

    case "markRead": {
      const readMsgId = (payload as { messageId: string })?.messageId;
      const readRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${readMsgId}/modify`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ removeLabelIds: ["UNREAD"] }),
        }
      );
      if (!readRes.ok)
        return NextResponse.json(
          { error: "Failed to mark as read" },
          { status: readRes.status }
        );
      return NextResponse.json({ success: true, type: "gmail" });
    }

    case "reply": {
      const {
        messageId: replyToId,
        threadId,
        to: replyTo,
        subject: replySubject,
        body: replyBody,
      } = payload as {
        messageId: string;
        threadId: string;
        to: string;
        subject: string;
        body: string;
      };
      const rawReply = createRawEmail(
        replyTo,
        replySubject,
        replyBody,
        replyToId
      );
      const replyRes = await fetch(
        "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ raw: rawReply, threadId }),
        }
      );
      if (!replyRes.ok) {
        return NextResponse.json(
          { error: "Failed to send reply" },
          { status: replyRes.status }
        );
      }
      const replyData = await replyRes.json();
      return NextResponse.json({
        success: true,
        messageId: replyData.id,
        type: "gmail",
      });
    }

    default: {
      // List emails (default)
      const response = await fetch(
        "https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=15&labelIds=INBOX",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!response.ok)
        return NextResponse.json({ connected: false, type: "gmail" });
      const data = await response.json();

      const emails = await Promise.all(
        (data.messages || [])
          .slice(0, 10)
          .map(async (msg: { id: string }) => {
            const msgRes = await fetch(
              `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date`,
              { headers: { Authorization: `Bearer ${accessToken}` } }
            );
            if (!msgRes.ok) return null;
            const msgData = await msgRes.json();
            const headers = msgData.payload?.headers || [];
            const subject =
              headers.find((h: { name: string }) => h.name === "Subject")
                ?.value || "(No subject)";
            const from =
              headers.find((h: { name: string }) => h.name === "From")
                ?.value || "";
            return {
              id: msg.id,
              threadId: msgData.threadId,
              subject,
              from,
              snippet: msgData.snippet || "",
              date: new Date(
                parseInt(msgData.internalDate)
              ).toLocaleDateString(),
              unread: (msgData.labelIds || []).includes("UNREAD"),
            };
          })
      );

      return NextResponse.json({
        connected: true,
        type: "gmail",
        emails: emails.filter(Boolean),
      });
    }
  }
}

// ─── Calendar ────────────────────────────────────────────────────────────────

async function handleCalendar(
  accessToken: string,
  action?: string,
  payload?: Record<string, unknown>
) {
  switch (action) {
    case "create": {
      const { summary, description, start, end, location, attendees } =
        payload as {
          summary: string;
          description?: string;
          start: string;
          end: string;
          location?: string;
          attendees?: string[];
        };

      const eventBody: Record<string, unknown> = {
        summary,
        description,
        start: { dateTime: start, timeZone: "UTC" },
        end: { dateTime: end, timeZone: "UTC" },
        location,
      };

      if (attendees?.length) {
        eventBody.attendees = attendees.map((email) => ({ email }));
      }

      const res = await fetch(
        "https://www.googleapis.com/calendar/v3/calendars/primary/events",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(eventBody),
        }
      );
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        return NextResponse.json(
          { error: "Failed to create event", details: errData },
          { status: res.status }
        );
      }
      const data = await res.json();
      return NextResponse.json({
        success: true,
        eventId: data.id,
        type: "calendar",
      });
    }

    case "delete": {
      const eventId = (payload as { eventId: string })?.eventId;
      const delRes = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (!delRes.ok)
        return NextResponse.json(
          { error: "Failed to delete event" },
          { status: delRes.status }
        );
      return NextResponse.json({ success: true, type: "calendar" });
    }

    default: {
      const now = new Date().toISOString();
      const weekLater = new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
      ).toISOString();
      const response = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${now}&timeMax=${weekLater}&maxResults=15&singleEvents=true&orderBy=startTime`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!response.ok)
        return NextResponse.json({ connected: false, type: "calendar" });
      const data = await response.json();

      const events = (data.items || []).map(
        (event: {
          id: string;
          summary: string;
          start: { dateTime?: string; date?: string };
          end: { dateTime?: string; date?: string };
          location?: string;
          attendees?: { length: number };
          description?: string;
        }) => ({
          id: event.id,
          title: event.summary || "(No title)",
          start: event.start?.dateTime || event.start?.date || "",
          end: event.end?.dateTime || event.end?.date || "",
          location: event.location,
          attendees: event.attendees?.length || 0,
          description: event.description,
        })
      );

      return NextResponse.json({
        connected: true,
        type: "calendar",
        events,
      });
    }
  }
}

// ─── Tasks ───────────────────────────────────────────────────────────────────

async function handleTasks(
  accessToken: string,
  action?: string,
  payload?: Record<string, unknown>
) {
  switch (action) {
    case "create": {
      const { title, notes, due } = payload as {
        title: string;
        notes?: string;
        due?: string;
      };
      // Get the default task list
      const listsRes = await fetch(
        "https://tasks.googleapis.com/tasks/v1/users/@me/lists",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!listsRes.ok)
        return NextResponse.json(
          { error: "Failed to get task lists" },
          { status: listsRes.status }
        );
      const listsData = await listsRes.json();
      const firstList = listsData.items?.[0];
      if (!firstList)
        return NextResponse.json(
          { error: "No task list found" },
          { status: 404 }
        );

      const taskBody: Record<string, unknown> = { title, notes };
      if (due)
        taskBody.due = new Date(due).toISOString();

      const res = await fetch(
        `https://tasks.googleapis.com/tasks/v1/lists/${firstList.id}/tasks`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(taskBody),
        }
      );
      if (!res.ok) {
        return NextResponse.json(
          { error: "Failed to create task" },
          { status: res.status }
        );
      }
      const data = await res.json();
      return NextResponse.json({
        success: true,
        taskId: data.id,
        type: "tasks",
      });
    }

    case "complete": {
      const { taskId, listId } = payload as {
        taskId: string;
        listId?: string;
      };
      let targetListId = listId;
      if (!targetListId) {
        const lr = await fetch(
          "https://tasks.googleapis.com/tasks/v1/users/@me/lists",
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const ld = await lr.json();
        targetListId = ld.items?.[0]?.id;
      }
      const res = await fetch(
        `https://tasks.googleapis.com/tasks/v1/lists/${targetListId}/tasks/${taskId}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: "completed" }),
        }
      );
      if (!res.ok)
        return NextResponse.json(
          { error: "Failed to complete task" },
          { status: res.status }
        );
      return NextResponse.json({ success: true, type: "tasks" });
    }

    case "delete": {
      const { taskId: delTaskId, listId: delListId } = payload as {
        taskId: string;
        listId?: string;
      };
      let targetDelListId = delListId;
      if (!targetDelListId) {
        const lr = await fetch(
          "https://tasks.googleapis.com/tasks/v1/users/@me/lists",
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const ld = await lr.json();
        targetDelListId = ld.items?.[0]?.id;
      }
      await fetch(
        `https://tasks.googleapis.com/tasks/v1/lists/${targetDelListId}/tasks/${delTaskId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      return NextResponse.json({ success: true, type: "tasks" });
    }

    default: {
      const response = await fetch(
        "https://tasks.googleapis.com/tasks/v1/users/@me/lists",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!response.ok)
        return NextResponse.json({ connected: false, type: "tasks" });
      const listsData = await response.json();
      const firstList = listsData.items?.[0];
      if (!firstList)
        return NextResponse.json({
          connected: true,
          type: "tasks",
          tasks: [],
        });

      const tasksRes = await fetch(
        `https://tasks.googleapis.com/tasks/v1/lists/${firstList.id}/tasks?maxResults=20`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!tasksRes.ok)
        return NextResponse.json({ connected: false, type: "tasks" });
      const tasksData = await tasksRes.json();

      const tasks = (tasksData.items || []).map(
        (task: {
          id: string;
          title: string;
          due?: string;
          status: string;
          notes?: string;
        }) => ({
          id: task.id,
          title: task.title,
          due: task.due
            ? new Date(task.due).toLocaleDateString()
            : undefined,
          completed: task.status === "completed",
          notes: task.notes,
        })
      );

      return NextResponse.json({
        connected: true,
        type: "tasks",
        tasks,
        listId: firstList.id,
      });
    }
  }
}

// ─── Meet ────────────────────────────────────────────────────────────────────

async function handleMeet(accessToken: string) {
  const now = new Date().toISOString();
  const dayLater = new Date(
    Date.now() + 24 * 60 * 60 * 1000
  ).toISOString();
  const response = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${now}&timeMax=${dayLater}&maxResults=10&singleEvents=true&orderBy=startTime`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!response.ok)
    return NextResponse.json({ connected: false, type: "meet" });
  const data = await response.json();

  const meetings = (data.items || [])
    .filter(
      (event: { hangoutLink?: string; conferenceData?: unknown }) =>
        event.hangoutLink || event.conferenceData
    )
    .map(
      (event: {
        id: string;
        summary: string;
        start: { dateTime?: string };
        hangoutLink?: string;
        attendees?: { length: number };
      }) => ({
        id: event.id,
        title: event.summary || "(No title)",
        time: event.start?.dateTime
          ? new Date(event.start.dateTime).toLocaleString()
          : "",
        link: event.hangoutLink || "",
        participants: event.attendees?.length || 0,
      })
    );

  return NextResponse.json({ connected: true, type: "meet", meetings });
}

// ─── Drive ───────────────────────────────────────────────────────────────────

async function handleDrive(
  accessToken: string,
  action?: string,
  payload?: Record<string, unknown>
) {
  switch (action) {
    case "upload": {
      const { name, mimeType, content } = payload as {
        name: string;
        mimeType: string;
        content: string;
      };
      const metadata = JSON.stringify({ name, mimeType });
      const boundary = "workspace_boundary";
      const body = [
        `--${boundary}`,
        "Content-Type: application/json; charset=UTF-8",
        "",
        metadata,
        `--${boundary}`,
        `Content-Type: ${mimeType}`,
        "",
        content,
        `--${boundary}--`,
      ].join("\r\n");

      const res = await fetch(
        "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": `multipart/related; boundary=${boundary}`,
          },
          body,
        }
      );
      if (!res.ok) {
        return NextResponse.json(
          { error: "Failed to upload file" },
          { status: res.status }
        );
      }
      const data = await res.json();
      return NextResponse.json({
        success: true,
        fileId: data.id,
        type: "drive",
      });
    }

    case "delete": {
      const fileId = (payload as { fileId: string })?.fileId;
      await fetch(
        `https://www.googleapis.com/drive/v3/files/${fileId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      return NextResponse.json({ success: true, type: "drive" });
    }

    default: {
      const response = await fetch(
        "https://www.googleapis.com/drive/v3/files?pageSize=15&fields=files(id,name,mimeType,modifiedTime,webViewLink,iconLink,size,owners)&orderBy=modifiedTime desc",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!response.ok)
        return NextResponse.json({ connected: false, type: "drive" });
      const data = await response.json();
      return NextResponse.json({
        connected: true,
        type: "drive",
        files: (data.files || []).map(
          (f: {
            id: string;
            name: string;
            mimeType: string;
            modifiedTime: string;
            webViewLink: string;
            size?: string;
          }) => ({
            id: f.id,
            name: f.name,
            mimeType: f.mimeType,
            modifiedTime: f.modifiedTime,
            webViewLink: f.webViewLink,
            size: f.size,
          })
        ),
      });
    }
  }
}

// ─── Docs ────────────────────────────────────────────────────────────────────

async function handleDocs(
  accessToken: string,
  action?: string,
  payload?: Record<string, unknown>
) {
  switch (action) {
    case "create": {
      const { title } = payload as { title: string };
      const res = await fetch("https://docs.googleapis.com/v1/documents", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title }),
      });
      if (!res.ok)
        return NextResponse.json(
          { error: "Failed to create document" },
          { status: res.status }
        );
      const data = await res.json();
      return NextResponse.json({
        success: true,
        documentId: data.documentId,
        title: data.title,
        type: "docs",
      });
    }

    case "read": {
      const docId = (payload as { documentId: string })?.documentId;
      const res = await fetch(
        `https://docs.googleapis.com/v1/documents/${docId}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!res.ok)
        return NextResponse.json(
          { error: "Failed to read document" },
          { status: res.status }
        );
      const data = await res.json();
      // Extract text content
      let textContent = "";
      if (data.body?.content) {
        for (const element of data.body.content) {
          if (element.paragraph?.elements) {
            for (const el of element.paragraph.elements) {
              if (el.textRun?.content) {
                textContent += el.textRun.content;
              }
            }
          }
        }
      }
      return NextResponse.json({
        connected: true,
        type: "docs",
        document: {
          id: data.documentId,
          title: data.title,
          content: textContent,
        },
      });
    }

    default: {
      // List recent Google Docs via Drive API
      const response = await fetch(
        "https://www.googleapis.com/drive/v3/files?pageSize=10&fields=files(id,name,modifiedTime,webViewLink)&q=mimeType='application/vnd.google-apps.document'&orderBy=modifiedTime desc",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!response.ok)
        return NextResponse.json({ connected: false, type: "docs" });
      const data = await response.json();
      return NextResponse.json({
        connected: true,
        type: "docs",
        documents: (data.files || []).map(
          (f: {
            id: string;
            name: string;
            modifiedTime: string;
            webViewLink: string;
          }) => ({
            id: f.id,
            name: f.name,
            modifiedTime: f.modifiedTime,
            webViewLink: f.webViewLink,
          })
        ),
      });
    }
  }
}

// ─── Sheets ──────────────────────────────────────────────────────────────────

async function handleSheets(
  accessToken: string,
  action?: string,
  payload?: Record<string, unknown>
) {
  switch (action) {
    case "create": {
      const { title } = payload as { title: string };
      const res = await fetch(
        "https://sheets.googleapis.com/v4/spreadsheets",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            properties: { title },
          }),
        }
      );
      if (!res.ok)
        return NextResponse.json(
          { error: "Failed to create spreadsheet" },
          { status: res.status }
        );
      const data = await res.json();
      return NextResponse.json({
        success: true,
        spreadsheetId: data.spreadsheetId,
        title: data.properties.title,
        type: "sheets",
      });
    }

    case "read": {
      const { spreadsheetId, range } = payload as {
        spreadsheetId: string;
        range?: string;
      };
      const r = range || "Sheet1!A1:Z50";
      const res = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(r)}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!res.ok)
        return NextResponse.json(
          { error: "Failed to read spreadsheet" },
          { status: res.status }
        );
      const data = await res.json();
      return NextResponse.json({
        connected: true,
        type: "sheets",
        values: data.values || [],
        range: data.range,
      });
    }

    case "append": {
      const {
        spreadsheetId: appendId,
        range: appendRange,
        values,
      } = payload as {
        spreadsheetId: string;
        range?: string;
        values: string[][];
      };
      const r = appendRange || "Sheet1!A1";
      const res = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${appendId}/values/${encodeURIComponent(r)}:append?valueInputOption=USER_ENTERED`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ values }),
        }
      );
      if (!res.ok)
        return NextResponse.json(
          { error: "Failed to append data" },
          { status: res.status }
        );
      return NextResponse.json({ success: true, type: "sheets" });
    }

    default: {
      const response = await fetch(
        "https://www.googleapis.com/drive/v3/files?pageSize=10&fields=files(id,name,modifiedTime,webViewLink)&q=mimeType='application/vnd.google-apps.spreadsheet'&orderBy=modifiedTime desc",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!response.ok)
        return NextResponse.json({ connected: false, type: "sheets" });
      const data = await response.json();
      return NextResponse.json({
        connected: true,
        type: "sheets",
        spreadsheets: (data.files || []).map(
          (f: {
            id: string;
            name: string;
            modifiedTime: string;
            webViewLink: string;
          }) => ({
            id: f.id,
            name: f.name,
            modifiedTime: f.modifiedTime,
            webViewLink: f.webViewLink,
          })
        ),
      });
    }
  }
}

// ─── Slides ──────────────────────────────────────────────────────────────────

async function handleSlides(
  accessToken: string,
  action?: string,
  payload?: Record<string, unknown>
) {
  switch (action) {
    case "create": {
      const { title } = payload as { title: string };
      const res = await fetch(
        "https://slides.googleapis.com/v1/presentations",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ title }),
        }
      );
      if (!res.ok)
        return NextResponse.json(
          { error: "Failed to create presentation" },
          { status: res.status }
        );
      const data = await res.json();
      return NextResponse.json({
        success: true,
        presentationId: data.presentationId,
        title: data.title,
        type: "slides",
      });
    }

    default: {
      const response = await fetch(
        "https://www.googleapis.com/drive/v3/files?pageSize=10&fields=files(id,name,modifiedTime,webViewLink)&q=mimeType='application/vnd.google-apps.presentation'&orderBy=modifiedTime desc",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!response.ok)
        return NextResponse.json({ connected: false, type: "slides" });
      const data = await response.json();
      return NextResponse.json({
        connected: true,
        type: "slides",
        presentations: (data.files || []).map(
          (f: {
            id: string;
            name: string;
            modifiedTime: string;
            webViewLink: string;
          }) => ({
            id: f.id,
            name: f.name,
            modifiedTime: f.modifiedTime,
            webViewLink: f.webViewLink,
          })
        ),
      });
    }
  }
}

// ─── Contacts ────────────────────────────────────────────────────────────────

async function handleContacts(accessToken: string) {
  const response = await fetch(
    "https://people.googleapis.com/v1/people/me/connections?pageSize=50&personFields=names,emailAddresses,photos,organizations",
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!response.ok)
    return NextResponse.json({ connected: false, type: "contacts" });
  const data = await response.json();

  const contacts = (data.connections || []).map(
    (person: {
      resourceName: string;
      names?: { displayName: string }[];
      emailAddresses?: { value: string }[];
      photos?: { url: string }[];
      organizations?: { name: string; title?: string }[];
    }) => ({
      id: person.resourceName,
      name: person.names?.[0]?.displayName || "Unknown",
      email: person.emailAddresses?.[0]?.value || "",
      photo: person.photos?.[0]?.url || "",
      organization: person.organizations?.[0]?.name || "",
      jobTitle: person.organizations?.[0]?.title || "",
    })
  );

  return NextResponse.json({ connected: true, type: "contacts", contacts });
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function createRawEmail(
  to: string,
  subject: string,
  body: string,
  inReplyTo?: string
): string {
  const headers = [
    `To: ${to}`,
    `Subject: ${subject}`,
    "Content-Type: text/html; charset=utf-8",
    "MIME-Version: 1.0",
  ];
  if (inReplyTo) {
    headers.push(`In-Reply-To: ${inReplyTo}`);
    headers.push(`References: ${inReplyTo}`);
  }
  const email = headers.join("\r\n") + "\r\n\r\n" + body;
  return Buffer.from(email)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}
