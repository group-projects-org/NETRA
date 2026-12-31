import { useState } from "react";
import {UserRound, Mail,Phone,Building2,MapPin,Camera,Save,X,CheckCircle2,ShieldCheck,LockKeyhole,} from "lucide-react";
export default function ExaminerProfile({ examiner, saved, onSave }) {
  const savedProfile = saved?.profile ?? {
    name: examiner.name || "",
    email: examiner.email || "",
    phone: examiner.phone || "",
    organization: examiner.organization || "",
    department: examiner.department || "",
    designation: examiner.role || "Examiner",
    location: "",
    alternateEmail: "",
    address: "",
  };

  const savedPhoto = saved?.photo ?? "";

  const [profile, setProfile] = useState(savedProfile);
  const [photo, setPhoto] = useState(savedPhoto);
  const [message, setMessage] = useState(null);

  const update = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
    setMessage(null);
  };

  const requiredFields = [
    "name", "email", "phone", "organization", "department",
  ];

  const completion = Math.round(
    (requiredFields.filter((field) => profile[field]?.trim()).length /
      requiredFields.length) * 100
  );

  const saveProfile = (e) => {
    e.preventDefault();
    if (!profile.name.trim() || !profile.email.trim() || !profile.phone.trim() || !profile.organization.trim() || !profile.department.trim()) {
      setMessage({ type: "error", text: "Please complete all required fields." });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) {
      setMessage({ type: "error", text: "Please enter a valid email address." });
      return;
    }

    onSave({ profile, photo });
    setMessage({ type: "success", text: "Profile changes saved in this session." });
  };

  const cancelChanges = () => {
    setProfile(savedProfile);
    setPhoto(savedPhoto);
    setMessage(null);
  };

  const field = (label, key, Icon, required = false, type = "text") => (
    <label className="block">
      <span className="field-label">
        {label}{required && <span className="text-error"> *</span>}
      </span>
      <div className="field-group">
        <span className="border-r border-border/60 px-3 py-2.5 text-muted">
          <Icon size={17} />
        </span>
        <input
          type={type}
          value={profile[key]}
          onChange={(e) => update(key, e.target.value)}
          required={required}
          maxLength={key === "phone" ? 20 : 150}
          placeholder={`Enter ${label.toLowerCase()}`}
        />
      </div>
    </label>
  );

  const readOnlyField = (label, value, Icon) => (
    <div>
      <span className="field-label">
        {label}
      </span>
      <div className="inset flex items-center gap-3 rounded-lg px-3 py-2.5">
        <Icon size={17} className="shrink-0 text-muted" />
        <span className="truncate text-sm font-medium text-secondary">
          {value || "Not available"}
        </span>
      </div>
    </div>
  );

  const sectionTitle = (title, subtitle) => (
    <div className="mb-5">
      <h2 className="panel__title">
        {title}
      </h2>
      <p className="mt-1 text-xs text-secondary">
        {subtitle}
      </p>
    </div>
  );

  return (
    <form onSubmit={saveProfile} className="space-y-5">
      {/* Heading and completion */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <h1 className="page-title">
            My Profile
          </h1>
          <p className="page-subtitle">
            Manage your personal information and account details.
          </p>
        </div>

        <div className="panel flex items-center gap-3 px-4 py-3">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-full text-xs font-bold text-accent"
            style={{
              background: `conic-gradient(var(--color-accent) ${completion}%, var(--color-surface-elevated) ${completion}%)`,
            }}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface">
              {completion}%
            </span>
          </div>
          <div>
            <p className="text-sm font-bold text-text">
              Profile completion
            </p>
            <p className="text-xs text-secondary">
              {completion === 100 ? "Required fields complete" : "Complete required fields"}
            </p>
          </div>
          {completion === 100 && (
            <CheckCircle2 size={19} className="text-success" />
          )}
        </div>
      </div>

      {/* Personal information */}
      <section className="panel p-5 sm:p-6">
        {sectionTitle("Personal Information", "Your name and contact details.")}

        <div className="grid gap-6 lg:grid-cols-[180px_minmax(0,1fr)]">
          <div className="flex flex-col items-center border-b border-border/60 pb-5 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-5">
            <div className="relative">
              <div className="avatar h-24 w-24 text-2xl">
                {photo ? (
                  <img src={photo} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  profile.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "EX"
                )}
              </div>
              <label title="Upload profile photo" className="absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-surface text-accent-text bg-accent transition-colors hover:bg-accent-strong">
                <Camera size={16} />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 2 * 1024 * 1024) {
                      setMessage({ type: "error", text: "Profile photo must be smaller than 2 MB." });
                      e.target.value = "";
                      return;
                    }
                    setPhoto(URL.createObjectURL(file));
                    setMessage(null);
                  }}
                />
              </label>
            </div>
            <p className="mt-3 text-sm font-semibold text-text">
              {profile.name || "Your name"}
            </p>
            <p className="mt-1 text-center text-xs text-secondary">
              Examiner · {examiner.id}
            </p>
            <p className="mt-3 text-center text-2xs text-secondary">
              JPG, PNG or WEBP · Max 2 MB
            </p>
          </div>

          <div className="grid content-start gap-4 sm:grid-cols-2">
            {field("Full Name", "name", UserRound, true)}
            {field("Phone Number", "phone", Phone, true, "tel")}
            {field("Email Address", "email", Mail, true, "email")}
            {field("Alternate Email", "alternateEmail", Mail, false, "email")}
          </div>
        </div>
      </section>

      {/* Organization and account */}
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="panel p-5 sm:p-6">
          {sectionTitle("Organization Details", "Your official work information.")}
          <div className="space-y-4">
            {field("Organization", "organization", Building2, true)}
            {field("Department", "department", Building2, true)}
            {field("Designation", "designation", UserRound)}
            {field("Location / Office", "location", MapPin)}
          </div>
          <div className="mt-4">
            {field("Office Address", "address", MapPin)}
          </div>
        </section>

        <section className="panel p-5 sm:p-6">
          {sectionTitle("Account Information", "System-managed details that cannot be edited here.")}
          <div className="space-y-4">
            {readOnlyField("Examiner ID", examiner.id, ShieldCheck)}
            {readOnlyField("Role", examiner.role, UserRound)}
            {readOnlyField("Account Status", examiner.status, CheckCircle2)}
            {readOnlyField("Last Login", examiner.lastLogin, LockKeyhole)}
          </div>
          <div className="alert mt-5 text-xs leading-5">
            Your Examiner ID, role and account status are controlled by the administrator.
          </div>
        </section>
      </div>

      {/* Feedback and actions */}
      {message && (
        <p role="status" className={`alert alert--${message.type}`}>
          {message.text}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3 border-t border-border/60 pt-4">
        <button
          type="button"
          onClick={cancelChanges}
          className="button button--outline"
        >
          <X size={16} /> Cancel
        </button>
        <button
          type="submit"
          className="button button--primary"
        >
          <Save size={16} /> Save Changes
        </button>
      </div>
    </form>
  );
};
