"use client";

import { Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/library/date";
import { showError, showSuccess } from "@/library/toast";

/** A spreadsheet would run a cell starting with these as a formula. */
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;

const EmailList = ({ contacts }: { contacts: MarketingContact[] }) => {
  const download = () => {
    const rows = [["Name", "Email", "Agreed on"], ...contacts.map((c) => [c.name, c.email, c.optedInAt.slice(0, 10)])];
    // The leading mark lets Excel read names with accents correctly.
    const blob = new Blob(["\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "lota-marketing-emails.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(contacts.map((c) => c.email).join(", "));
      showSuccess("Email addresses copied");
    } catch {
      showError("We could not copy. Download the file instead.");
    }
  };

  return (
    <div className="grid max-w-4xl gap-6">
      <div className="grid gap-1">
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Email list</h1>
        <p className="text-muted-foreground">
          {contacts.length} {contacts.length === 1 ? "person has" : "people have"} agreed to marketing email. Only email
          these, and give each message a way to unsubscribe.
        </p>
      </div>

      {contacts.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          Nobody has agreed yet. People can tick the box when they sign up, or in their account menu.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            <Button type="button" className="h-11 rounded-full px-5" onClick={download}>
              <Download aria-hidden="true" />
              Download CSV
            </Button>
            <Button type="button" variant="outline" className="h-11 rounded-full px-5" onClick={() => void copy()}>
              <Copy aria-hidden="true" />
              Copy addresses
            </Button>
          </div>
          <ul className="grid divide-y rounded-2xl border bg-card">
            {contacts.map((contact) => (
              <li key={contact.email} className="grid gap-0.5 p-4">
                <p className="font-medium">{contact.name}</p>
                <p className="text-sm break-all text-muted-foreground">
                  {contact.email} · agreed {formatDate(contact.optedInAt)}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default EmailList;
