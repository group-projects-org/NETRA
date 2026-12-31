import { useState } from "react";
import { useNavigate } from "react-router-dom";

const departments = [
  "Computer Science",
  "Information Technology",
  "Electronics",
  "Mechanical Engineering",
  "Civil Engineering",
  "Electrical Engineering",
  "Other",
];

const initialFormData = {
  fullName: "",
  email: "",
  phone: "",
  department: "",
};

export default function AddExaminer() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState(initialFormData);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [successData, setSuccessData] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  const validate = () => {
    const next = {};

    if (!formData.fullName.trim()) {
      next.fullName = "Please enter the examiner's full name.";
    }

    if (!formData.email.trim()) {
      next.email = "Email address is required.";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
    ) {
      next.email = "Please enter a valid email address.";
    }

    if (!formData.phone.trim()) {
      next.phone = "Phone number is required.";
    } else if (!/^\d{10,15}$/.test(formData.phone.trim())) {
      next.phone = "Enter a valid phone number.";
    }

    if (!formData.department) {
      next.department = "Please select a department.";
    }

    setErrors(next);

    return Object.keys(next).length === 0;
  };

  // Create examiner through backend API
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    try {
      setLoading(true);

      const response = await fetch(
        `${import.meta.env.VITE_NODE_API_URL}/api/admin/examiners/add`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...formData,
            fullName: formData.fullName.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim(),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to create examiner."
        );
      }

      setSuccessData({
        fullName: result.data?.fullName || formData.fullName.trim(),
        email: result.data?.email || formData.email.trim().toLowerCase(),
        message: result.message || "Examiner created and credentials email sent successfully.",
      });
    } catch (error) {
      setErrors((prev) => ({
        ...prev,
        submit: error.message || "Something went wrong.",
      }));
    } finally {
      setLoading(false);
    }
  };

  // Reset form for another examiner
  const handleAddAnother = () => {
    setFormData(initialFormData);
    setErrors({});
    setSuccessData(null);
  };

  const inputStyle =
    "w-full rounded-md border border-border bg-surface px-3.5 py-3 text-sm text-text outline-none transition placeholder:text-muted hover:border-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

  const labelStyle =
    "mb-2 block text-sm font-medium text-secondary";

  const fieldError = (name) =>
    errors[name] ? (
      <p className="mt-1.5 text-xs text-error">
        {errors[name]}
      </p>
    ) : null;

  return (
    <div className="min-h-screen bg-bg text-text">

      {/* Minimal Header */}
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-lg font-bold text-text">
              N
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-wide text-accent">
                NETRA
              </h1>
              <p className="text-[9px] font-medium tracking-[2px] text-muted">
                SECURE EXAMINATION SYSTEM
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/admin/dashboard")}
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-secondary transition hover:bg-surface-elevated hover:text-text"
          >
            <span>â†</span>
            <span className="hidden sm:inline">
              Back to Dashboard
            </span>
            <span className="sm:hidden">Back</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-9 sm:px-8 sm:py-12">

        {/* Breadcrumb */}
        <div className="mb-7 flex items-center gap-2 text-xs text-muted">
          <span>Administration</span>
          <span className="text-secondary">/</span>
          <span className="font-medium text-accent">
            Add Examiner
          </span>
        </div>

        {/* Page Heading */}
        <div className="mb-9">
          <div className="mb-3 inline-flex items-center gap-2 rounded border border-accent/30 bg-accent/10 px-2.5 py-1.5 text-[10px] font-semibold tracking-[1.3px] text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            EXAMINER MANAGEMENT
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-text sm:text-3xl">
            Add New Examiner
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Create an examiner account by providing their basic
            information. NETRA will take care of account credentials
            automatically.
          </p>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,1fr)_310px]">

          {/* Form Section */}
          <section className="overflow-hidden rounded-lg border border-border bg-surface shadow-[0_2px_8px_rgba(15,23,42,0.03)]">

            <div className="border-b border-border px-6 py-5 sm:px-8">
              <h3 className="text-base font-semibold text-text">
                Examiner Details
              </h3>

              <p className="mt-1 text-xs text-muted">
                Fields marked with * are mandatory.
              </p>
            </div>

            {/* SUCCESS SCREEN */}
            {successData ? (
              <div className="px-6 py-12 sm:px-8">
                <div className="mx-auto max-w-md text-center">

                  <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-3xl text-success">
                    ✓
                  </div>

                  <h3 className="text-xl font-semibold text-text">
                    Examiner Created Successfully
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-muted">
                    {successData.message}
                  </p>

                  <div className="mt-8 space-y-5 rounded-lg border border-border bg-surface p-5 text-left">

                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted">
                        Examiner Name
                      </p>
                      <p className="mt-1.5 text-sm font-semibold text-text">
                        {successData.fullName}
                      </p>
                    </div>

                    <div className="border-t border-slate-200 pt-4">
                      <p className="text-xs font-medium uppercase tracking-wider text-muted">
                        Credentials Sent To
                      </p>
                      <p className="mt-1.5 break-all text-sm font-semibold text-[#174b85]">
                        {successData.email}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                      <span className="text-xs text-slate-500">Account Status</span>
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                        Active
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">Password Change</span>
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                        Required at first login
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-left">
                    <p className="text-xs font-semibold text-emerald-800">
                      Email Notification
                    </p>
                    <p className="mt-1 text-xs leading-5 text-emerald-700">
                      The Examiner ID and temporary password are sent directly to the examiner's email address. For security, these credentials are not displayed here.
                    </p>
                  </div>

                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={handleAddAnother}
                      className="w-full rounded-md bg-[#174b85] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#123c6b]"
                    >
                      Add Another Examiner
                    </button>
                  </div>
                </div>
              </div>
            ) : (

              /* EXAMINER FORM */
              <form noValidate onSubmit={handleSubmit}>

                <div className="px-6 py-7 sm:px-8">

                  {/* Personal Information */}
                  <div className="mb-7">

                    <h4 className="mb-5 text-sm font-semibold text-text">
                      Personal Information
                    </h4>

                    <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">

                      <div className="sm:col-span-2">
                        <label className={labelStyle}>
                          Full Name <span className="text-error">*</span>
                        </label>

                        <input
                          type="text"
                          name="fullName"
                          value={formData.fullName}
                          onChange={handleChange}
                          placeholder="Enter full name"
                          className={inputStyle}
                          autoComplete="name"
                        />

                        {fieldError("fullName")}
                      </div>

                      <div>
                        <label className={labelStyle}>
                          Email Address <span className="text-error">*</span>
                        </label>

                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          placeholder="name@organization.com"
                          className={inputStyle}
                          autoComplete="email"
                        />

                        {fieldError("email")}
                      </div>

                      <div>
                        <label className={labelStyle}>
                          Phone Number <span className="text-error">*</span>
                        </label>

                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          placeholder="Enter phone number"
                          className={inputStyle}
                          autoComplete="tel"
                        />

                        {fieldError("phone")}
                      </div>

                      <div className="sm:col-span-2">
                        <label className={labelStyle}>
                          Department <span className="text-error">*</span>
                        </label>

                        <select
                          name="department"
                          value={formData.department}
                          onChange={handleChange}
                          className={`${inputStyle} ${
                            !formData.department
                              ? "text-muted"
                              : ""
                          }`}
                        >
                          <option value="">
                            Select department
                          </option>

                          {departments.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>

                        {fieldError("department")}
                      </div>

                    </div>
                  </div>

                  {/* Account Settings */}
                  <div className="border-t border-border/60 pt-7">

                    <h4 className="mb-4 text-sm font-semibold text-text">
                      Account Settings
                    </h4>

                    <div className="rounded-md border border-border bg-surface p-4 sm:p-5">

                      <div className="flex gap-3">

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-surface text-accent shadow-sm">
                          <svg
                            viewBox="0 0 24 24"
                            width="19"
                            height="19"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                          >
                            <rect
                              x="4"
                              y="10"
                              width="16"
                              height="11"
                              rx="2"
                            />
                            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                          </svg>
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-text">
                            Automatic account credentials
                          </p>

                          <p className="mt-1 text-xs leading-5 text-muted">
                            A unique Examiner ID and temporary password
                            will be generated automatically after
                            submission. The password will be securely
                            hashed before storage.
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4">

                        <div>
                          <p className="text-[10px] font-semibold tracking-wider text-muted">
                            EXAMINER ID
                          </p>

                          <p className="mt-1.5 text-sm font-medium text-secondary">
                            Auto-generated
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] font-semibold tracking-wider text-muted">
                            INITIAL STATUS
                          </p>

                          <p className="mt-1.5 text-sm font-medium text-success">
                            Active
                          </p>
                        </div>

                      </div>
                    </div>
                  </div>

                  {/* API Error */}
                  {errors.submit && (
                    <div
                      role="alert"
                      className="mt-6 rounded-md border border-error/40 bg-error/10 px-4 py-3 text-sm text-red-700"
                    >
                      {errors.submit}
                    </div>
                  )}

                </div>

                {/* Form Footer */}
                <div className="flex flex-col-reverse gap-3 border-t border-border bg-surface/70 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">

                  <p className="text-xs text-muted">
                    <span className="text-error">*</span> Required information
                  </p>

                  <div className="flex flex-col-reverse gap-3 sm:flex-row">

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setFormData(initialFormData);
                        setErrors({});
                      }}
                      className="rounded-md border border-border bg-surface px-5 py-2.5 text-sm font-medium text-secondary transition hover:bg-surface-elevated disabled:opacity-50"
                    >
                      Clear Form
                    </button>

                    <button
                      type="submit"
                      disabled={loading}
                      className="rounded-md bg-accent px-6 py-2.5 text-sm font-medium text-text transition hover:bg-accent focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loading ? (
                        <span className="flex items-center justify-center gap-2">
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                          Creating...
                        </span>
                      ) : (
                        <>
                          Create Examiner <span className="ml-1">â†’</span>
                        </>
                      )}
                    </button>

                  </div>
                </div>

              </form>
            )}
          </section>

          {/* Information Panel */}
          <aside className="space-y-5">

            <section className="rounded-lg border border-border bg-surface p-5">

              <h3 className="text-sm font-semibold text-text">
                What happens next?
              </h3>

              <p className="mt-1 text-xs text-muted">
                Account creation workflow
              </p>

              <div className="mt-6 space-y-5">

                {[
                  [
                    "01",
                    "Submit details",
                    "Admin enters and submits examiner information.",
                  ],
                  [
                    "02",
                    "Generate credentials",
                    "NETRA creates a unique ID and temporary password.",
                  ],
                  [
                    "03",
                    "Email credentials",
                    "The Examiner ID and temporary password are emailed directly to the examiner.",
                  ],
                ].map(([number, title, description]) => (
                  <div key={number} className="flex gap-3">

                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface-elevated text-xs font-semibold text-secondary">
                      {number}
                    </div>

                    <div>
                      <p className="text-sm font-medium text-text">
                        {title}
                      </p>

                      <p className="mt-1 text-xs leading-5 text-muted">
                        {description}
                      </p>
                    </div>
                  </div>
                ))}

              </div>
            </section>

            <section className="rounded-lg border border-accent/30 bg-accent p-5">

              <div className="flex items-center gap-2">

                <svg
                  viewBox="0 0 24 24"
                  width="19"
                  height="19"
                  fill="none"
                  stroke="#174b85"
                  strokeWidth="1.8"
                >
                  <path d="M12 3 4 6v5c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-3Z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>

                <h3 className="text-sm font-semibold text-accent">
                  Data Security
                </h3>

              </div>

              <p className="mt-3 text-xs leading-6 text-secondary">
                Examiner passwords are processed securely on the backend
                using password hashing. Plain-text passwords are never
                stored in the database.
              </p>
            </section>

            <p className="px-1 text-[11px] leading-5 text-muted">
              NETRA Â· Secure Examination Management System
            </p>

          </aside>
        </div>
      </main>
    </div>
  );
}
