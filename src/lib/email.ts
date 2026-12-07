// Correos del servicio con Resend (https://resend.com/docs/api-reference/emails/send-email).
// El dominio libtual.com tiene que estar verificado en Resend para enviar desde él.
const FROM = "Libtual <no-responder@libtual.com>";

type Email = { to: string; subject: string; html: string; text: string };

// Devuelve si Resend aceptó el correo; un fallo de red cuenta como no enviado.
export async function sendEmail({ to, subject, html, text }: Email): Promise<boolean> {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.EMAIL_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [to], subject, html, text }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
