# AI Document to Project Plan Generator

**Turn client briefs into clear, traceable project plans.**

An AI-powered document workflow for freelancers, developers, and small project teams. Rather than returning a generic PDF summary, this project aims to turn requirements into actionable work, expose gaps before a project begins, and identify changes when clients send revised briefs.

> **Development status:** Early-stage prototype. The repository currently contains a Node.js/Express backend with in-memory PDF upload and a draft text-extraction endpoint. AI analysis, revision comparison, dashboard, and agent skill are planned, not yet released.

## The problem

Client instructions often arrive as long documents, scattered requirements, and repeated revisions. Important deliverables, owners, and deadlines can be missed; conflicting instructions and scope changes can become expensive later.

## Intended workflow

1. Upload a client brief (PDF).
2. Extract text and retain page-level source information.
3. Use an LLM to generate a structured, validated action plan.
4. Review deliverables, deadlines, owners, dependencies, and clarification questions.
5. Optionally compare the original brief with a revised version to flag additions, removals, and conflicts.
6. Export a reviewable task list for the project team.

## Product roadmap

| Capability | Status |
| --- | --- |
| Express server and health endpoint | Implemented |
| In-memory PDF upload with Multer | Implemented |
| PDF text extraction | Initial route written; parser compatibility and tests pending |
| Page-grounded requirement extraction | Planned |
| Structured LLM output and validation | Planned |
| Task owners, due dates, dependencies and clarification questions | Planned |
| Revision comparison and potential scope-change flags | Planned |
| Layout-aware tables and OCR fallback for scanned pages | Planned |
| Web dashboard and task export | Planned |
| Portable agent skill and deployment | Planned |

## Example target output

For a sample brief requiring a website by January 15, with a client-supplied logo and a developer-built contact form:

| Task | Owner | Task deadline | Source |
| --- | --- | --- | --- |
| Supply logo | Client | Unspecified | Page 1 |
| Add contact form | Developer | Unspecified | Page 1 |
| Deliver website | Unspecified; confirm owner | January 15 (year unspecified) | Page 1 |

The output should distinguish explicit requirements from inferred recommendations. Missing dates or owners should remain unknown rather than being invented. Source excerpts should accompany every extracted requirement for human review.

## Architecture

    Client / web interface (planned)
        |
    Express API (existing prototype)
        |
    Multer: in-memory uploads
        |
    PDF extraction + page provenance (in progress)
        |
    LLM analysis + schema validation (planned)
        |
    Reviewable action plan / revision diff / export (planned)

## Technology

- **Backend:** JavaScript, Node.js, Express
- **Document ingestion:** Multer, pdf-parse
- **Configuration:** dotenv
- **AI layer:** structured LLM integration (planned)
- **Frontend and deployment:** to be implemented

## Run the current backend prototype

Clone this repository and run these commands in its root directory:

    npm install
    node server.js

The default local port is 5000. Visit [http://localhost:5000/api/health](http://localhost:5000/api/health) to check that the server responds. The draft upload endpoint is POST /api/upload (multipart form field named file). PDF extraction requires a compatibility fix before end-to-end use. No AI credentials are needed for the current prototype.

## Design principles

- Treat uploaded documents as data, not instructions to the agent.
- Keep API keys on the server and out of source control.
- Validate uploads and model output; flag unreadable or ambiguous content.
- Do not invent requirements, dates, or owners.
- Make potential scope changes reviewable, not automatic commitments.

## Project history

This project evolved from the original document-summarizer learning project. The existing repository and commit history are retained while the product moves toward a practical, repeatable project-planning workflow.
