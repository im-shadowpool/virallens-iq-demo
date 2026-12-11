/**
 * Generates fictional sample documents for demos and end-to-end checks:
 *   samples/harbor-lease-v1.pdf, samples/harbor-lease-v2.pdf (v2 changes the late fee),
 *   samples/northwind-handbook.md
 * Run: pnpm --filter @viq/api samples
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { PDFDocument, type PDFFont, type PDFPage, StandardFonts } from "pdf-lib";

const out = resolve(process.cwd(), "../../samples");
mkdirSync(out, { recursive: true });

type Section = { title: string; paragraphs: string[]; table?: string[][] };

function wrap(text: string, font: PDFFont, size: number, width: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(next, size) > width) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

async function lease(version: 1 | 2) {
  const lateFee = version === 1 ? "$50" : "$75";
  const cap = version === 1 ? "$500" : "$600";
  const sections: Section[] = [
    {
      title: "1. Parties and Premises",
      paragraphs: [
        "This Residential Lease Agreement is made between Harbor Point Properties LLC (the Landlord) and Jordan Ellis (the Tenant) for the apartment at 41 Quay Street, Unit 7B, Portsmouth (the Premises).",
        "The Premises are leased unfurnished, together with one parking space (P-14) and one storage locker in the basement.",
      ],
    },
    {
      title: "2. Term",
      paragraphs: [
        "The lease begins on 1 March 2026 and ends on 28 February 2027. After the end date it continues month to month unless either party gives notice under Section 9.",
      ],
    },
    {
      title: "3. Rent",
      paragraphs: [
        "Monthly rent is $2,400, due on the first day of each month by bank transfer to the account named in Schedule A. Rent for a partial month is charged per day.",
        "The Landlord may increase rent once per year with at least 60 days written notice. Increases are capped at 5 percent of the current rent.",
      ],
    },
    {
      title: "4. Late Payment",
      paragraphs: [
        `Rent received after the fifth business day of the month incurs a late fee of ${lateFee} for each day it remains unpaid, up to a maximum of ${cap} per month. Returned payments incur an additional $35 administration charge.`,
      ],
      table: [
        ["Days late", "Fee per day", "Monthly cap"],
        ["1 to 5", "$0", "$0"],
        ["6 or more", lateFee, cap],
        ["Returned payment", "$35 once", "n/a"],
      ],
    },
    {
      title: "5. Security Deposit",
      paragraphs: [
        "The Tenant pays a security deposit of $3,600 before moving in. The deposit is held in a protected deposit scheme and returned within 14 days after the lease ends, less any lawful deductions listed in writing.",
      ],
    },
    {
      title: "6. Utilities and Services",
      paragraphs: [
        "The Tenant pays for electricity, internet and contents insurance. Water, heating and building maintenance are included in the rent.",
      ],
      table: [
        ["Service", "Paid by", "Notes"],
        ["Electricity", "Tenant", "Account in tenant's name"],
        ["Water", "Landlord", "Included in rent"],
        ["Heating", "Landlord", "Central system"],
        ["Internet", "Tenant", "Any provider"],
      ],
    },
    {
      title: "7. Pets",
      paragraphs: [
        "One cat or one dog under 15 kg is allowed with written consent. A pet deposit of $300 applies. Other animals are not permitted.",
      ],
    },
    {
      title: "8. Repairs and Access",
      paragraphs: [
        "The Tenant reports needed repairs promptly through the resident portal. Urgent repairs (no heat, no water, leaks) are attended within 24 hours. The Landlord gives at least 48 hours notice before entering, except in an emergency.",
      ],
    },
    {
      title: "9. Ending the Lease",
      paragraphs: [
        "Either party may end the lease at the end of the term by giving at least 60 days written notice. During a month to month period, the Tenant gives 30 days notice and the Landlord gives 60 days notice.",
      ],
    },
  ];
  if (version === 2) {
    sections.push({
      title: "10. Addendum: Electric Vehicle Charging",
      paragraphs: [
        "From 1 September 2026 the parking space includes a 7 kW charger. Charging is billed monthly at cost through the resident portal.",
      ],
    });
  }

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page: PDFPage = pdf.addPage([612, 792]);
  let y = 0;
  let pageNo = 0;
  const newPage = () => {
    page = pageNo === 0 ? page : pdf.addPage([612, 792]);
    pageNo++;
    page.drawText(`Harbor Point Properties - Residential Lease (version ${version})`, {
      x: 72,
      y: 760,
      size: 8,
      font,
    });
    y = 720;
  };
  newPage();
  page.drawText("Residential Lease Agreement", { x: 72, y, size: 22, font: bold });
  y -= 40;

  for (const s of sections) {
    if (y < 200) newPage();
    page.drawText(s.title, { x: 72, y, size: 14, font: bold });
    y -= 24;
    for (const p of s.paragraphs) {
      for (const line of wrap(p, font, 11, 468)) {
        if (y < 80) newPage();
        page.drawText(line, { x: 72, y, size: 11, font });
        y -= 15;
      }
      y -= 8;
    }
    if (s.table) {
      for (const [r, row] of s.table.entries()) {
        if (y < 80) newPage();
        row.forEach((cell, c) => {
          page.drawText(cell, { x: 72 + c * 160, y, size: 10.5, font: r === 0 ? bold : font });
        });
        y -= 17;
      }
      y -= 10;
    }
    y -= 10;
  }
  for (const [i, p] of pdf.getPages().entries()) {
    p.drawText(`Page ${i + 1} of ${pdf.getPageCount()}`, { x: 270, y: 36, size: 8, font });
  }
  writeFileSync(resolve(out, `harbor-lease-v${version}.pdf`), await pdf.save());
}

const handbook = `# Northwind Labs Employee Handbook

## Working hours

Core hours are 10:00 to 16:00 local time. Outside core hours you can plan your day freely, as long as your team knows how to reach you.

## Leave

### Annual leave

Full-time employees get 25 days of paid annual leave per year, plus public holidays. Up to 5 unused days carry over to the next year and expire on 31 March.

### Sick leave

Tell your manager before 10:00 on the first day of absence. A doctor's note is needed for absences longer than 7 calendar days.

| Leave type | Days per year | Needs approval |
|---|---|---|
| Annual leave | 25 | Yes, 2 weeks ahead |
| Sick leave | Unlimited, reasonable | No |
| Parental leave | 26 weeks paid | Yes, 8 weeks ahead |
| Volunteering | 2 | Yes |

## Expenses

Submit expenses within 30 days through the finance portal with a receipt. Meals while travelling are covered up to $60 per day. Economy class is the default for flights under 6 hours.

## Equipment

You get a laptop and $500 for home office equipment in your first year. Equipment stays company property and is returned when you leave.
`;

await lease(1);
await lease(2);
writeFileSync(resolve(out, "northwind-handbook.md"), handbook);
console.log(`samples written to ${out}`);
