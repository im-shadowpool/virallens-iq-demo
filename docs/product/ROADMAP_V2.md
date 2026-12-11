# Roadmap: v2 and beyond

v1 does one thing very well: chat with your documents and trust the answers. These features build on the same foundation (parsed documents, versions, citations). Not in v1; listed so the architecture leaves room for them.

## Strong next steps (build on what v1 already has)

| Feature                       | What it does                                                                                                            | Why it fits                                                               |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| **What changed?**             | Compare v1 and v2 of a document: added, removed and changed clauses, explained in plain language with citations to both | We already store versions; the brief says users upload new versions often |
| **Compare documents**         | Side-by-side table across several documents ("notice period in all 5 vendor contracts")                                 | Same retrieval, run per document                                          |
| **Key dates and obligations** | Pull deadlines, renewals, payment dates into a timeline; export to calendar (.ics)                                      | The Document Brief already finds dates                                    |
| **Table export**              | Download any extracted table as CSV/XLSX                                                                                | Tables are already parsed                                                 |
| **Answer reports**            | Save a set of Q&As with citations as a shareable PDF                                                                    | Citations are already structured                                          |

## Collaboration

- **Workspaces / collections**: group documents by project; chats scoped to a collection.
- **Team sharing** with roles (viewer, editor), and audit logs of who asked what.
- **Shared links** to a single answer with its sources (read-only, expiring).

## More inputs

- Spreadsheets (XLSX/CSV), images and scanned documents (OCR), PowerPoint, email (.eml), web pages by URL.
- Import from Google Drive, Dropbox, OneDrive.
- Email-in: forward an attachment to a personal address to upload it.

## Smarter answers

- Multilingual questions across documents in other languages (bge-m3 already supports this).
- Clause finder with templates (indemnity, termination, liability caps).
- Study mode: flashcards and quizzes from a manual or policy.
- Voice questions.
- Confidence explanations ("I found 2 relevant passages, but they disagree").

## Platform

- Usage limits and paid plans; per-user cost tracking.
- Bring your own LLM key, or a local model for fully on-premise use.
- Public API and webhooks.
- Browser extension: ask about the PDF you're reading.
