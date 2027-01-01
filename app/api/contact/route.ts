import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface ContactPayload {
  name?: string;
  email?: string;
  topic?: string;
  category?: string;
  subject?: string;
  message?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHeader(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export async function POST(request: Request) {
  let body: ContactPayload;
  try {
    body = (await request.json()) as ContactPayload;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const topic = typeof body.topic === "string" ? body.topic.trim() : "";
  const category =
    typeof body.category === "string" ? body.category.trim() : "";
  const customSubject =
    typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (name.length < 2) {
    return NextResponse.json(
      { error: "Please enter your name." },
      { status: 400 },
    );
  }

  if (!EMAIL_RE.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  if (message.length < 10) {
    return NextResponse.json(
      { error: "Please share a brief message (at least 10 characters)." },
      { status: 400 },
    );
  }

  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  const toEmail = process.env.CONTACT_TO_EMAIL?.trim() || gmailUser;

  if (!gmailUser || !gmailAppPassword || !toEmail) {
    console.error(
      "Missing GMAIL_USER or GMAIL_APP_PASSWORD environment variables.",
    );
    return NextResponse.json(
      { error: "Email service is not configured yet. Please email directly." },
      { status: 500 },
    );
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: gmailUser,
      pass: gmailAppPassword,
    },
  });

  const subjectLine = sanitizeHeader(
    `Point Of Flix — ${topic || "Message"} from ${name}${
      category ? ` [${category}]` : ""
    }${customSubject ? `: ${customSubject}` : ""}`,
  );

  const textLines = [
    `Name: ${name}`,
    `Email: ${email}`,
    topic ? `Topic: ${topic}` : "",
    category ? `Area / Context: ${category}` : "",
    customSubject ? `Subject: ${customSubject}` : "",
    "",
    "Message:",
    message,
  ].filter((line, index) => line !== "" || index === 5);

  const rows: Array<[string, string]> = [
    ["Name", name],
    ["Email", email],
    ...(topic ? ([["Topic", topic]] as Array<[string, string]>) : []),
    ...(category
      ? ([["Area / Context", category]] as Array<[string, string]>)
      : []),
    ...(customSubject
      ? ([["Subject", customSubject]] as Array<[string, string]>)
      : []),
  ];

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #0a0a0a;">
      <div style="padding: 20px 24px; background: #0a0a0a; color: #f5f4f6; border-radius: 16px 16px 0 0;">
        <div style="font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #a9a8b1;">Point Of Flix</div>
        <h2 style="margin: 6px 0 0; font-size: 22px; font-weight: 600;">New Contact Message</h2>
      </div>
      <div style="padding: 24px; border: 1px solid #e2e2e5; border-top: none; border-radius: 0 0 16px 16px; background: #ffffff;">
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
          ${rows
            .map(
              ([label, val]) => `
            <tr>
              <td style="padding: 10px 12px; border-bottom: 1px solid #e2e2e5; font-weight: 600; width: 160px; color: #66666c; font-size: 13px;">${escapeHtml(label)}</td>
              <td style="padding: 10px 12px; border-bottom: 1px solid #e2e2e5; color: #0a0a0a; font-size: 14px;">${escapeHtml(val)}</td>
            </tr>`,
            )
            .join("")}
        </table>
        <div style="padding: 16px; background: #f0f0f1; border: 1px solid #e2e2e5; border-radius: 12px;">
          <div style="font-weight: 600; margin-bottom: 8px; color: #66666c; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase;">Message</div>
          <div style="white-space: pre-wrap; line-height: 1.6; color: #0a0a0a; font-size: 14px;">${escapeHtml(message)}</div>
        </div>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"${sanitizeHeader(name)} (Point Of Flix)" <${gmailUser}>`,
      to: toEmail,
      replyTo: sanitizeHeader(email),
      subject: subjectLine,
      text: textLines.join("\n"),
      html,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to send contact email:", err);
    return NextResponse.json(
      {
        error:
          "Failed to send your message. Please try again or email directly.",
      },
      { status: 500 },
    );
  }
}
