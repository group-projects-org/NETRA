import { Bell } from "lucide-react";
export default function Notifications({
  Card,
  SectionHeader,
  notifications,
  setNotificationOpen,
}) {
  return (
    <Card>
      <SectionHeader
        icon={Bell}
        title="Notifications"
        action="View all"
        onAction={() => setNotificationOpen(true)}
      />

      <div className="divide-y divide-border/60">
        {notifications.slice(0, 4).map((item) => (
          <div key={item.id} className="px-4 py-3">
            <div className="flex gap-3">
              <span
                className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                  item.type === "warning"
                    ? "bg-error"
                    : item.type === "info"
                    ? "bg-accent"
                    : "bg-success"
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2">
                  <p className="text-xs font-medium text-text">{item.title}</p>
                  <span className="text-2xs text-secondary">{item.time}</span>
                </div>
                <p className="mt-1 text-xs leading-5 text-secondary">
                  {item.message}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
