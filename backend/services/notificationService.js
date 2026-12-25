import nodemailer from "nodemailer";

/**
 * Sends an email via SMTP when SMTP_HOST, SMTP_USER, and SMTP_PASS are set.
 * Safely falls back to console logging when SMTP is not configured so local
 * development and testing never fail.
 */
export async function sendEmail({ to, subject, text, html }) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.log(`[Email preview - SMTP not configured] To: ${to} | Subject: ${subject}`);
    return { sent: false, channel: "email", reason: "SMTP not configured" };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: Number(SMTP_PORT) === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: SMTP_FROM || `"MovieList" <${SMTP_USER}>`,
      to,
      subject,
      text,
      html,
    });

    return { sent: true, channel: "email" };
  } catch (error) {
    console.error("Email notification failed:", error.message);
    return { sent: false, channel: "email", reason: error.message };
  }
}

/**
 * Sends an SMS via the Twilio REST API when Twilio credentials are configured
 * and the recipient provided a phone number.
 */
export async function sendSms({ to, body }) {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER } =
    process.env;

  if (!to) {
    return { sent: false, channel: "sms", reason: "No phone number provided" };
  }

  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_FROM_NUMBER) {
    console.log(`[SMS preview - Twilio not configured] To: ${to} | Message: ${body}`);
    return { sent: false, channel: "sms", reason: "Twilio not configured" };
  }

  try {
    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`;
    const credentials = Buffer.from(
      `${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`
    ).toString("base64");

    const params = new URLSearchParams({
      To: to,
      From: TWILIO_FROM_NUMBER,
      Body: body,
    });

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Twilio error (${response.status}): ${errorText}`);
    }

    return { sent: true, channel: "sms" };
  } catch (error) {
    console.error("SMS notification failed:", error.message);
    return { sent: false, channel: "sms", reason: error.message };
  }
}

export async function sendWelcomeNotifications(user) {
  const emailResult = await sendEmail({
    to: user.email,
    subject: "Welcome to MovieList!",
    text: `Hi ${user.name}, welcome to MovieList! Your account is ready and your watchlist is now synced to the cloud.`,
    html: `<h2>Welcome to MovieList, ${user.name}!</h2>
           <p>Your account is ready. Start searching for movies, rating favorites, and tracking your watch progress from any device.</p>`,
  });

  const smsResult = await sendSms({
    to: user.phone,
    body: `Welcome to MovieList, ${user.name}! Your personal movie watchlist account is now active.`,
  });

  return { email: emailResult, sms: smsResult };
}

export async function sendContactConfirmation({ name, email, subject }) {
  return sendEmail({
    to: email,
    subject: `We received your message: ${subject}`,
    text: `Hi ${name}, thank you for contacting MovieList. Our team has received your message regarding "${subject}" and will review it soon.`,
    html: `<p>Hi ${name},</p>
           <p>Thank you for contacting <strong>MovieList</strong>. We received your message regarding <em>${subject}</em> and an administrator will review it soon.</p>`,
  });
}
