# Demo video script (about 3 minutes)

Record at 1440 × 900, light theme, with a fresh account. Have `samples/harbor-lease-v1.pdf`, `harbor-lease-v2.pdf` and `northwind-handbook.md` on the desktop.

## 1. The promise (15 s)

Homepage, scroll once through the hero and the pipeline animation.

> "ViralLens IQ answers questions about your documents, and every answer shows the exact words it came from. When the documents don't say, it tells you instead of guessing."

## 2. Upload and read (35 s)

1. Sign in, land on the empty library.
2. Drag `harbor-lease-v1.pdf` and `northwind-handbook.md` onto the page. Point at the live stages: reading, splitting, indexing, writing the brief.
3. Open the lease. Show the brief: summary, parties, key facts with page numbers, suggested questions.

> "Most people never read the whole lease someone sent them. The brief tells you what's in it and what you can ask."

## 3. Ask, and check the answer (45 s)

1. Click the suggested question about the monthly rent. Point at the stages as they tick: understanding, searching, ranking, writing, checking every quote.
2. Click the `[1]` chip. The source panel shows the passage with the quoted words highlighted and "The quoted words appear in this passage exactly as highlighted."
3. Ask "What is the late fee?" and open the table citation: the matching row is highlighted. Click **Open original at p. 1**.

> "Every number links to a quote, and the app checked that quote against the document before showing the answer."

## 4. Refusing on purpose (25 s)

Ask "What is the landlord's bank account number?"

> "The lease mentions an account but never gives the number. Instead of inventing one, it says so and shows the closest passages, so you can look yourself."

## 5. Newer version wins (30 s)

1. Library, lease menu, **Upload new version**, choose `harbor-lease-v2.pdf`. Show "v1 answers until v2 is ready".
2. Ask the late fee again in a new chat: $75 instead of $50, citing v2.
3. Back in the first chat, the old citation now says "a newer version exists".

## 6. Delete means gone (30 s)

1. Ask "How many days of annual leave do we get?" (answered from the handbook, with its citation).
2. Delete the handbook from the library. Read the dialog aloud: file, versions, search index, and chat answers that quoted it.
3. Back in that chat, the answer text and its quote are gone, replaced by a note that the source was deleted.

## 7. The decision I'd defend (20 s)

> "The decision I'd defend hardest is that refusing is a feature. There are three checks in code, not just a prompt: a grader that rejects weak passages, the model's own 'insufficient' answer, and a word-for-word quote check after writing. On our evaluation it answered all 10 answerable questions and declined all 5 it couldn't support, with every quote verified."

End on `docs/eval/RESULTS.md` or the README's evaluation table.
