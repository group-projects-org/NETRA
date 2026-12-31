import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Brand from "../common/Brand";
import describeError from "../common/describeError";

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

// The API accepts digits only, so drop the "+", spaces and dashes people type.
const cleanPhone = (phone) => phone.replace(/[\s()+-]/g, "");

export default function AddExaminer({ embedded = false }) {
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
    } else if (!/^\d{10,15}$/.test(cleanPhone(formData.phone))) {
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
            phone: cleanPhone(formData.phone),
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
        submit: describeError(error, "Something went wrong."),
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

  const fieldClass = (name) =>
    `field ${errors[name] ? "field--invalid" : ""}`;

  const fieldError = (name) =>
    errors[name] ? (
      <p className="field-error">
        {errors[name]}
      </p>
    ) : null;

  return (
    <div className={embedded ? "text-text" : "min-h-screen bg-bg text-text"}>

      {/* Standalone page header; the admin dashboard supplies its own */}
      {!embedded && (
        <header className="topbar px-0">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <Brand tagline="Secure Examination System" />

            <button
              type="button"
              onClick={() => navigate("/admin/dashboard")}
              className="button button--outline button--sm"
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">
                Back to Dashboard
              </span>
              <span className="sm:hidden">Back</span>
            </button>
          </div>
        </header>
      )}

      <main className={embedded ? "w-full" : "mx-auto w-full max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"}>

        {/* Breadcrumb */}
        <div className="mb-5 flex items-center gap-2 text-xs text-secondary">
          <span>Administration</span>
          <span>/</span>
          <span className="font-medium text-accent">
            Add Examiner
          </span>
        </div>

        {/* Page Heading */}
        <div className="mb-7">
          <div className="section-label mb-3">
            EXAMINER MANAGEMENT
          </div>

          <h1 className="page-title">
            Add New Examiner
          </h1>

          <p className="page-subtitle max-w-2xl leading-6">
            Create an examiner account by providing their basic
            information. NETRA will take care of account credentials
            automatically.
          </p>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_310px]">

          {/* Form Section */}
          <section className="panel overflow-hidden">

            <div className="panel__header">
              <h3 className="panel__title">
                Examiner Details
              </h3>

              <p className="text-xs text-secondary">
                Fields marked with * are mandatory.
              </p>
            </div>

            {/* SUCCESS SCREEN */}
            {successData ? (
              <div className="px-5 py-12">
                <div className="mx-auto max-w-md text-center">

                  <div className="icon-tile icon-tile--success mx-auto mb-5 h-16 w-16 rounded-full text-2xl">
                    ✓
                  </div>

                  <h3 className="text-xl font-extrabold tracking-tight text-text">
                    Examiner Created Successfully
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-secondary">
                    {successData.message}
                  </p>

                  <div className="inset mt-8 space-y-5 p-5 text-left">

                    <div>
                      <p className="eyebrow">
                        Examiner Name
                      </p>
                      <p className="mt-1.5 text-sm font-semibold text-text">
                        {successData.fullName}
                      </p>
                    </div>

                    <div className="border-t border-border/60 pt-4">
                      <p className="eyebrow">
                        Credentials Sent To
                      </p>
                      <p className="mt-1.5 break-all text-sm font-semibold text-accent">
                        {successData.email}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-border/60 pt-4">
                      <span className="text-xs text-secondary">Account Status</span>
                      <span className="badge badge--success">
                        Active
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-secondary">Password Change</span>
                      <span className="badge badge--warning">
                        Required at first login
                      </span>
                    </div>
                  </div>

                  <div className="alert alert--success mt-5 block text-left">
                    <p className="text-xs font-semibold">
                      Email Notification
                    </p>
                    <p className="mt-1 text-xs leading-5">
                      The Examiner ID and temporary password are sent directly to the examiner's email address. For security, these credentials are not displayed here.
                    </p>
                  </div>

                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={handleAddAnother}
                      className="button button--primary w-full"
                    >
                      Add Another Examiner
                    </button>
                  </div>
                </div>
              </div>
            ) : (

              /* EXAMINER FORM */
              <form noValidate onSubmit={handleSubmit}>

                <div className="p-5 sm:p-6">

                  {/* Personal Information */}
                  <div className="mb-7">

                    <h4 className="mb-4 text-sm font-bold text-text">
                      Personal Information
                    </h4>

                    <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">

                      <div className="sm:col-span-2">
                        <label className="field-label">
                          Full Name <span className="text-error">*</span>
                        </label>

                        <input
                          type="text"
                          name="fullName"
                          value={formData.fullName}
                          onChange={handleChange}
                          placeholder="Enter full name"
                          className={fieldClass("fullName")}
                          autoComplete="name"
                        />

                        {fieldError("fullName")}
                      </div>

                      <div>
                        <label className="field-label">
                          Email Address <span className="text-error">*</span>
                        </label>

                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          placeholder="name@organization.com"
                          className={fieldClass("email")}
                          autoComplete="email"
                        />

                        {fieldError("email")}
                      </div>

                      <div>
                        <label className="field-label">
                          Phone Number <span className="text-error">*</span>
                        </label>

                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          placeholder="Enter phone number"
                          className={fieldClass("phone")}
                          autoComplete="tel"
                        />

                        {fieldError("phone")}
                      </div>

                      <div className="sm:col-span-2">
                        <label className="field-label">
                          Department <span className="text-error">*</span>
                        </label>

                        <select
                          name="department"
                          value={formData.department}
                          onChange={handleChange}
                          className={`${fieldClass("department")} ${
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

                    <h4 className="mb-4 text-sm font-bold text-text">
                      Account Settings
                    </h4>

                    <div className="inset p-4 sm:p-5">

                      <div className="flex gap-3">

                        <div className="icon-tile">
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

                          <p className="mt-1 text-xs leading-5 text-secondary">
                            A unique Examiner ID and temporary password
                            will be generated automatically after
                            submission. The password will be securely
                            hashed before storage.
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-4 border-t border-border/60 pt-4">

                        <div>
                          <p className="eyebrow">
                            EXAMINER ID
                          </p>

                          <p className="mt-1.5 text-sm font-medium text-secondary">
                            Auto-generated
                          </p>
                        </div>

                        <div>
                          <p className="eyebrow">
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
                      className="alert alert--error mt-6"
                    >
                      {errors.submit}
                    </div>
                  )}

                </div>

                {/* Form Footer */}
                <div className="flex flex-col-reverse gap-3 border-t border-border/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">

                  <p className="text-xs text-secondary">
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
                      className="button button--outline"
                    >
                      Clear Form
                    </button>

                    <button
                      type="submit"
                      disabled={loading}
                      className="button button--primary"
                    >
                      {loading ? (
                        <span className="flex items-center justify-center gap-2">
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent-text/30 border-t-accent-text" />
                          Creating...
                        </span>
                      ) : (
                        <>
                          Create Examiner <ArrowRight size={16} />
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

            <section className="panel p-5">

              <h3 className="panel__title">
                What happens next?
              </h3>

              <p className="mt-1 text-xs text-secondary">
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

                    <div className="icon-tile h-8 w-8 rounded-lg font-mono text-xs font-semibold">
                      {number}
                    </div>

                    <div>
                      <p className="text-sm font-medium text-text">
                        {title}
                      </p>

                      <p className="mt-1 text-xs leading-5 text-secondary">
                        {description}
                      </p>
                    </div>
                  </div>
                ))}

              </div>
            </section>

            <section className="panel panel--accent p-5">

              <div className="flex items-center gap-2 text-accent">

                <svg
                  viewBox="0 0 24 24"
                  width="19"
                  height="19"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M12 3 4 6v5c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-3Z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>

                <h3 className="text-base font-bold">
                  Data Security
                </h3>

              </div>

              <p className="mt-3 text-xs leading-6 text-secondary">
                Examiner passwords are processed securely on the backend
                using password hashing. Plain-text passwords are never
                stored in the database.
              </p>
            </section>

            <p className="px-1 text-2xs leading-5 text-secondary">
              NETRA · Secure Examination Management System
            </p>

          </aside>
        </div>
      </main>
    </div>
  );
}
