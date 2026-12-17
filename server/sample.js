// Fictional handbook, generated without reading any uploaded PDFs.
export const chapters = [
  [
    "Studio access",
    "Harbor Studio is a shared workspace for independent designers. The studio opens at 8 AM on weekdays and closes at 7 PM. On Saturdays, the front desk opens at 10 AM and closes at 4 PM. The building is closed every Sunday. Visitors enter through the green door on Alder Street. Staff members can help first-time guests locate a desk and get connected. A quiet area is available on the west side of the building. Please speak softly near the reading benches and keep the entrance clear. For step-free access, use the courtyard elevator next to the main stairs.",
  ],
  [
    "Membership",
    "A standard membership costs $48 per month. The monthly fee includes ten visits to the studio and access to the reading room. Members may pause their subscription for up to two months each year. A day pass costs $14 and covers one person during regular opening hours. Bring a photo ID when you collect your first pass at the reception desk. Membership cards cannot be shared with another visitor. Lost cards can be replaced at the front desk after your identity is confirmed. Each replacement card costs $6. All prices in this guide are in US dollars.",
  ],
  [
    "Meeting rooms",
    "The Cedar meeting room seats six people. The larger Birch meeting room seats twelve people and has a projector. Both rooms contain a whiteboard, a table and adjustable lights. Members can reserve a meeting room for up to three hours per day. Bookings open seven days in advance. Visit the member portal and select the time you need. When your meeting ends, erase the board and return the chairs to the table. If your plans change, release your reservation through the portal. Room cancellations must be made at least four hours before the start time.",
  ],
  [
    "Equipment loans",
    "Members can borrow a camera for three days. The camera kit includes a charger and a padded bag. The late fee for a camera is $5 per day. Return cameras directly to a staff member at the equipment desk. Tripods are included on request and must be returned with the kit. A portable microphone is also available for use inside the building. Equipment is checked for damage before each loan. Notify the desk if any accessories are missing. Do not leave equipment in the lobby. Renewals are only available when no other member has reserved the item.",
  ],
  [
    "Printing",
    "The print lab is on the second floor beside the supply closet. Each member receives 30 free black and white pages per month. Color printing costs $0.40 per page. Print credits expire at the end of the month. To start a print job, sign in at the terminal with your membership card and select a file. Review the preview before you confirm the print job. Use the recycling tray for clean scrap paper. The lab does not accept outside paper stock. For help with a jam, call the print desk rather than opening the printer case.",
  ],
  [
    "Travel and parking",
    "Bus route 17 stops directly outside Harbor Studio. The nearest train station is Willow Square. Bicycle parking is in the covered courtyard. Use a personal lock and remove your bicycle before the studio closes. The public garage is across the street from the studio. Members receive two hours of free car parking with a validated ticket. Bring your garage ticket to reception before leaving. The garage has designated accessible parking spaces next to its pedestrian exit. Do not park in the loading bay beside the studio entrance.",
  ],
];

export function samplePdf() {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [" +
      chapters.map((_, i) => 4 + i * 2 + " 0 R").join(" ") +
      "] /Count " +
      chapters.length +
      " >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  for (const [title, body] of chapters) {
    const lines = body.match(/.{1,78}(?: |$)/g);
    const stream =
      "BT /F1 18 Tf 46 730 Td (" +
      title +
      ") Tj /F1 12 Tf 0 -32 Td 18 TL " +
      lines.map((line) => "(" + line.trim() + ") Tj T*").join(" ") +
      " ET";
    objects.push(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents " +
        (objects.length + 2) +
        " 0 R >>",
      "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream",
    );
  }
  let pdf = "%PDF-1.4\n",
    offsets = "0000000000 65535 f \n";
  objects.forEach((obj, i) => {
    offsets += String(pdf.length).padStart(10, "0") + " 00000 n \n";
    pdf += i + 1 + " 0 obj\n" + obj + "\nendobj\n";
  });
  const n = objects.length + 1;
  return Buffer.from(
    pdf +
      "xref\n0 " +
      n +
      "\n" +
      offsets +
      "trailer\n<< /Size " +
      n +
      " /Root 1 0 R >>\nstartxref\n" +
      pdf.length +
      "\n%%EOF\n",
  );
}
