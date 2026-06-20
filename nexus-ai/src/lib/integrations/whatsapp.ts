export type WhatsAppConfig = {
  phoneNumberId?: string;
  accessToken?: string;
  notifyPhone?: string;
};

export async function sendWhatsAppText(
  to: string,
  text: string,
  phoneNumberId: string,
  accessToken: string
): Promise<{ ok: boolean; error?: string }> {
  const normalizedTo = to.replace(/\D/g, "");
  if (!normalizedTo) {
    return { ok: false, error: "Número de destino inválido." };
  }

  const url = `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: normalizedTo,
        type: "text",
        text: { body: text.slice(0, 4096) },
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return { ok: false, error: `WhatsApp API ${res.status}: ${body.slice(0, 200)}` };
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Erro ao enviar WhatsApp.",
    };
  }
}
