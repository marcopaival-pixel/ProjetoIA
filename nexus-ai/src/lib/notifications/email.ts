export type SendEmailParams = {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
};

export type SendEmailResult = {
  ok: boolean;
  error?: string;
  skipped?: boolean;
};

export async function sendEmail(params: SendEmailParams): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL ?? "Athenas IA <noreply@athenas.ai>";
  const recipients = Array.isArray(params.to) ? params.to : [params.to];
  const validRecipients = recipients.filter((email) => email.includes("@"));

  if (validRecipients.length === 0) {
    return { ok: false, error: "Nenhum destinatário de e-mail válido." };
  }

  if (!apiKey) {
    console.log("[EMAIL] RESEND_API_KEY ausente — simulando envio:", {
      to: validRecipients,
      subject: params.subject,
    });
    return { ok: true, skipped: true };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: validRecipients,
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return { ok: false, error: `Resend ${res.status}: ${body.slice(0, 200)}` };
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Erro ao enviar e-mail.",
    };
  }
}
