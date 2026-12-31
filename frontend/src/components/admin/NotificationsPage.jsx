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
        <h1 className="page-title">
          Notifications
        </h1>

        <p className="page-subtitle">
          Send important messages and examination updates to examiners.
        </p>
      </div>

      <div className="panel p-5">
        <h2 className="panel__title mb-4"><Bell size={18} />Send Notification</h2>

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write an important message for examiners..."
          rows={4}
          className="field resize-none"
        />

        <button
          onClick={sendNotification}
          className="button button--primary mt-3"
        >
          <Send size={16} />
          Send Notification
        </button>

        {successMessage && (
          <div className="alert alert--success mt-3">
            {successMessage}
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel__header">
          <h2 className="panel__title"><Bell size={18} />Recent Notifications</h2>
        </div>

        <div className="p-10 text-center text-sm text-secondary">
          No notifications available.
        </div>
      </div>
    </div>
  );
}