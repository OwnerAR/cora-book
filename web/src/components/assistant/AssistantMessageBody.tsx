/** Tampilan teks balasan asisten: hormati baris baru + rapikan nomor langkah yang menempel. */

function normalizeAssistantText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\*\*/g, "")
    .replace(/(?<=[.:])\s+(?=\d+\.\s)/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function AssistantMessageBody({ text }: { text: string }) {
  const body = normalizeAssistantText(text);
  if (!body) return null;

  return (
    <div className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
      {body}
    </div>
  );
}