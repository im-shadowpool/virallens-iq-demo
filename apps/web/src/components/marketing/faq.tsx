import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SectionHeading } from "./section-heading";

const FAQ = [
  {
    q: "Does it ever make things up?",
    a: "It is built not to. Answers may only use passages retrieved from your documents, every claim carries a citation, and we check each quote against the original text after the answer is written. When the evidence is weak it declines instead of guessing.",
  },
  {
    q: "Who can see my documents?",
    a: "Only you. Separation is enforced by the database itself (row level security), so even a bug in our app code cannot return another person's files. Files are stored privately and are never shared through public links.",
  },
  {
    q: "What happens when I upload a new version?",
    a: "The new version becomes current as soon as it finishes processing. Answers only ever quote the current version. Older versions stay in the document's history so you can see what changed.",
  },
  {
    q: "What does delete remove?",
    a: "Everything: the stored file and all its versions, the extracted text, the search index, and the quoted passages in your past chats. Your chat history keeps a note that a source was deleted, nothing more.",
  },
  {
    q: "Which AI does it use?",
    a: "Search runs on our own server with an open embedding model. Answers are written by OpenAI models, which receive your question and the passages needed to answer it. This is a preview: our OpenAI project shares data with OpenAI to keep it free, so please don't upload anything confidential.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 py-24 md:py-32">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 md:px-8 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionHeading eyebrow="Questions" title="Good to know.">
          The short version: private, sourced, and honest about what it can't find.
        </SectionHeading>
        <Accordion type="single" collapsible className="w-full">
          {FAQ.map((item) => (
            <AccordionItem key={item.q} value={item.q}>
              <AccordionTrigger className="py-5 text-left text-lg font-medium hover:no-underline">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="pb-5 text-base leading-relaxed text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
