import { useState } from "react";
import { Bell, Send } from "lucide-react";
export default function NotificationsPage() {
  const [message, setMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const sendNotification = () => {
    if (!message.trim()) return;

    // this will be replaced with an API call.
    setSuccessMessage("Notification sent successfully.");
    setMessage("");

    setTimeout(() => {
      setSuccessMessage("");
    }, 3000);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-accent">
          Notifications
        </h1>

        <p className="mt-1 text-sm text-muted">
          Send important messages and examination updates to examiners.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="mb-4 flex items-center gap-2.5">
          <Bell size={19} className="text-accent" />

          <h2 className="text-[15px] font-semibold text-text">
            Send Notification
          </h2>
        </div>

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write an important message for examiners..."
          rows={4}
          className="w-full resize-none rounded-lg border border-border bg-surface p-3 text-sm outline-none focus:border-border focus:bg-surface"
        />

        <button
          onClick={sendNotification}
          className="mt-3 flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-text hover:bg-accent"
        >
          <Send size={16} />
          Send Notification
        </button>

        {successMessage && (
          <div className="mt-3 rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm font-medium text-success">
            {successMessage}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-border bg-surface shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="flex items-center gap-2.5 border-b border-border/60 px-5 py-4">
          <Bell size={19} className="text-accent" />

          <h2 className="text-[15px] font-semibold text-text">
            Recent Notifications
          </h2>
        </div>

        <div className="p-10 text-center text-sm text-muted">
          No notifications available.
        </div>
      </div>
    </div>
  );
}