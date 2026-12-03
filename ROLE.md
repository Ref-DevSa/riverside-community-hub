# My role on this project

**Developer:** Ref-DevSa (sole developer, individual project)

I designed, built, tested and documented Riverside Community Hub from the client brief to a deployable product.

## Responsibilities

- **Requirements**: turned the client brief into user stories, a data model and an API contract, and kept the scope to what the brief asked for.
- **Database and security**:
  - Designed the Postgres schema in Supabase, with migrations.
  - Wrote Row Level Security policies for every table and storage bucket.
  - Added database rules for:
    - double-booking protection
    - booking status changes
    - membership expiry
  - Wrote pgTAP tests for these rules.
- **Backend**: built the Express and TypeScript API:
  - Authentication middleware and role checks for members, staff and admins.
  - Validation and consistent error responses.
  - File uploads to Supabase Storage.
  - The donation CSV export.
- **Frontend**: built the React and TypeScript app:
  - Public pages.
  - Member dashboard and booking flow.
  - Staff and admin management screens.
  - Light and dark themes.
  - Loading, empty and error states.
  - Keyboard and screen-reader accessibility.
- **Testing**: tested every role end to end (API, database and browser), including the cases that should be refused, and fixed what the tests found.
- **Documentation and handover**:
  - README.
  - API reference.
  - ERD.
  - Test checklist.
  - A plain-language handover guide for the client's staff.
- **Delivery**: managed the work in Git, one feature branch per section, and prepared the app for deployment.

I directed and reviewed an AI coding assistant during development. The decisions, testing and final code are my own.
