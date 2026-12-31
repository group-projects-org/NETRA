# NETRA Directory Structure

This document describes the maintained source, test, and configuration layout. Local credentials and generated build or environment artifacts are intentionally excluded.

```text
NETRA/
|-- .github/
|   `-- workflows/
|       `-- ci.yml                          # Continuous integration workflow
|-- .gitignore
|-- LICENSE
|-- README.md
|-- docs/
|   |-- ENCODER.md
|   |-- NETRA-Logo.jpeg
|   `-- directory_structure.md
|-- backend/
|   |-- fastapi-server/
|   |   |-- .env.example
|   |   |-- main.py                         # Entry point: uvicorn main:app
|   |   |-- pyproject.toml                  # Python package and CLI metadata
|   |   |-- pytest.ini                      # Python test configuration
|   |   |-- requirements.txt                # Python runtime and test dependencies
|   |   |-- app/
|   |   |   |-- application.py              # Builds the app: middleware, error handlers, routes
|   |   |   |-- core/
|   |   |   |   |-- config.py               # All settings, read from the environment and .env
|   |   |   |   |-- exception_handlers.py
|   |   |   |   `-- logging.py
|   |   |   |-- db/
|   |   |   |   `-- database.py             # SQLAlchemy/MySQL connection
|   |   |   |-- middleware/
|   |   |   |   |-- rate_limit.py           # Global rate limit and per-route decorator
|   |   |   |   `-- request_logging.py
|   |   |   |-- repositories/
|   |   |   |   `-- examiners.py            # Queries on the examiners table
|   |   |   |-- routes/
|   |   |   |   |-- captcha.py              # Image captcha, code check and reCAPTCHA
|   |   |   |   |-- health.py               # Health check and diagnostic routes
|   |   |   |   |-- otp.py                  # Emailed one-time passwords
|   |   |   |   `-- root.py
|   |   |   |-- schemas/                    # Request and response bodies, one file per topic
|   |   |   |   |-- captcha.py
|   |   |   |   |-- common.py
|   |   |   |   |-- health.py
|   |   |   |   `-- otp.py
|   |   |   |-- services/
|   |   |   |   |-- captcha.py              # Draws captcha images
|   |   |   |   |-- email.py                # Mailjet
|   |   |   |   |-- otp.py
|   |   |   |   |-- rate_limiter.py         # Request counting, in memory or Redis
|   |   |   |   |-- recaptcha.py            # Google reCAPTCHA
|   |   |   |   |-- storage.py              # Redis with in-memory fallback
|   |   |   |   `-- verification_codes.py   # Stores and checks captcha texts and OTPs
|   |   |   `-- templates/
|   |   |       `-- otp_email.html
|   |   |-- forensic_steganography/
|   |   |   |-- __init__.py
|   |   |   |-- core/
|   |   |   |   |-- __init__.py
|   |   |   |   |-- config.py
|   |   |   |   |-- errors.py
|   |   |   |   |-- interleaver.py
|   |   |   |   `-- layout.py
|   |   |   `-- encoder/
|   |   |       |-- __init__.py
|   |   |       |-- __main__.py             # netra-encode CLI entry point
|   |   |       |-- bits.py
|   |   |       |-- fec.py
|   |   |       |-- occupancy.py
|   |   |       |-- payload.py
|   |   |       |-- pipeline.py
|   |   |       |-- placement.py
|   |   |       |-- renderer.py
|   |   |       `-- tile.py
|   |   |-- secure_document/
|   |   |   |-- __init__.py
|   |   |   |-- __main__.py                 # netra-secure-doc CLI entry point
|   |   |   |-- crypto.py
|   |   |   |-- errors.py
|   |   |   |-- keys.py
|   |   |   |-- printing.py
|   |   |   `-- service.py
|   |   `-- tests/
|   |       |-- __init__.py
|   |       |-- test_middlewares_and_config.py
|   |       |-- fastapi/
|   |       |   |-- conftest.py
|   |       |   |-- test_captcha_and_otp_routes.py
|   |       |   |-- test_database.py
|   |       |   |-- test_endpoints.py
|   |       |   |-- test_health_routes.py
|   |       |   `-- test_main_app.py
|   |       |-- forensic_steganography/
|   |       |   |-- __init__.py
|   |       |   |-- conftest.py
|   |       |   |-- test_fec.py
|   |       |   |-- test_interleaver.py
|   |       |   |-- test_layout.py
|   |       |   |-- test_payload.py
|   |       |   |-- test_pipeline.py
|   |       |   `-- test_tile.py
|   |       `-- secure_document/
|   |           |-- conftest.py
|   |           |-- test_cli.py
|   |           |-- test_crypto.py
|   |           |-- test_key_provider.py
|   |           |-- test_pdf_service.py
|   |           `-- test_printing.py
|   `-- node-server/
|       |-- .env.example
|       |-- app.js                         # Express application and routes mounting
|       |-- db.js                          # MySQL connection pool
|       |-- index.js                       # HTTP and Socket.IO server entry point
|       |-- package.json
|       |-- package-lock.json
|       |-- test-api.http
|       |-- middleware/
|       |   |-- authMiddleware.js          # JWT authentication middleware
|       |   `-- roleMiddleware.js          # Role-based authorization middleware
|       |-- routes/
|       |   |-- authRoutes.js              # Authentication (Examiner login)
|       |   |-- eventRoutes.js             # Examination events and scheduling
|       |   |-- ExaminerRoutes.js          # Examiner registration and management
|       |   `-- NotificationRoutes.js      # Notifications and real-time broadcasts
|       |-- stochastic-selection/
|       |   |-- index.js                   # Question paper randomized selection
|       |   `-- data/
|       |       |-- blueprint.js           # Topic and difficulty distribution blueprint
|       |       `-- mockQuestion.js        # Question dataset for generation
|       `-- tests/
|           |-- api/
|           |   |-- app.test.js
|           |   `-- routes.test.js
|           |-- middleware/
|           |   |-- authMiddleware.test.js
|           |   `-- roleMiddleware.test.js
|           `-- stochastic-selection/
|               `-- stochastic.test.js
`-- frontend/
    |-- .env.example
    |-- .gitignore
    |-- eslint.config.js
    |-- index.html
    |-- package.json
    |-- package-lock.json
    |-- vite.config.js
    |-- public/
    |   |-- favicon.svg
    |   |-- hero-bg.png
    |   |-- icons.svg
    |   |-- netra.png
    |   `-- netra-login.png
    |-- tests/
    |   |-- setup.js
    |   |-- App.test.jsx
    |   |-- components/
    |   |   |-- AddExaminer.test.jsx
    |   |   |-- Home.test.jsx
    |   |   |-- InfoPages.test.jsx
    |   |   |-- Login.test.jsx
    |   |   `-- ThemeToggle.test.jsx
    |   `-- context/
    |       `-- ThemeContext.test.jsx
    `-- src/
        |-- App.css
        |-- App.jsx
        |-- index.css
        |-- main.jsx
        |-- assets/
        |   |-- hero.png
        |   |-- react.svg
        |   `-- vite.svg
        |-- context/
        |   |-- ThemeContext.jsx
        |   `-- ThemeContextValue.js
        `-- components/
            |-- Home.jsx
            |-- InfoPages.jsx
            |-- Login.jsx
            |-- ThemeToggle.jsx
            |-- admin/
            |   |-- AddExaminer.jsx
            |   |-- AdminDashboard.jsx
            |   |-- AdminProfile.jsx
            |   |-- NotificationsPage.jsx
            |   `-- SchedulePage.jsx
            `-- examiner/
                |-- ExaminationCalendar.jsx
                |-- ExaminerDashboard.jsx
                |-- ExaminerProfile.jsx
                |-- Notifications.jsx
                |-- RecentPapers.jsx
                |-- UpcomingSchedule.jsx
                `-- UploadQuestionPaper.jsx
```

## Component Boundaries

| Component | Responsibility | Primary entry point |
| --- | --- | --- |
| Frontend | React 19 user interface, built with Vite and Tailwind CSS; tests run via Vitest | `frontend/src/main.jsx` |
| Node.js API | Express 5 API with Socket.IO real-time notifications and MySQL backend; tests use Node's built-in test runner | `backend/node-server/index.js` |
| Stochastic Selection | Algorithmic randomized question paper generation conforming to examination blueprints | `backend/node-server/stochastic-selection/index.js` |
| FastAPI application | HTTP API, health checks, and API documentation; tests use pytest | `backend/fastapi-server/main.py` |
| Forensic steganography | PDF watermark encoding, shared configuration, FEC, and CLI | `backend/fastapi-server/forensic_steganography/` |

### Adding an endpoint to the FastAPI application

1. Describe the request and response bodies in `app/schemas/`.
2. Put the logic in `app/services/`, and any SQL in `app/repositories/`. Neither should know about HTTP.
3. Add the route in `app/routes/`. It reads the request, calls the service or repository, and builds the response.
4. For a new route file, include its router in `app/routes/__init__.py`.

New settings go in `app/core/config.py` and `.env.example`; nothing else in `app/` reads environment variables.

Both backend services connect to MySQL. The Node and React projects use npm, as indicated by their `package-lock.json` files.

## Local and Generated Artifacts

The following are created locally and are not source-controlled application components: `.env`, `.venv/`, `node_modules/`, `frontend/dist/`, `__pycache__/`, and Python package metadata such as `*.egg-info/`. Use the corresponding `.env.example` files as templates; never place production secrets in this document or commit them.
