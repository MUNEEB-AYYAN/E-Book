const nodemailer = require('nodemailer');

// ─── Create transporter ───────────────────────────────────────────────────────
let transporter;

const getTransporter = () => {
  if (transporter) return transporter;

  if (process.env.NODE_ENV === 'test' || !process.env.EMAIL_USER) {
    // In test/dev without email creds — use ethereal (fake SMTP)
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: { user: 'test@ethereal.email', pass: 'testpassword' },
    });
    return transporter;
  }

  transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  return transporter;
};

// ─── Base send function ───────────────────────────────────────────────────────
const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const transport = getTransporter();
    const info = await transport.sendMail({
      from: process.env.EMAIL_FROM || 'E-Book Store <noreply@ebook-store.com>',
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''),
    });
    console.log(`📧  Email sent to ${to}: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`❌  Email failed to ${to}: ${error.message}`);
    // Don't throw — email failures should not break the main flow
  }
};

// ─── Order confirmation ───────────────────────────────────────────────────────
const sendOrderConfirmation = async ({ user, order }) => {
  const bookListHTML = order.books
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 12px; border-bottom:1px solid #f1f5f9;">${item.title}</td>
        <td style="padding:8px 12px; border-bottom:1px solid #f1f5f9; color:#64748b;">${item.author}</td>
        <td style="padding:8px 12px; border-bottom:1px solid #f1f5f9; text-align:right; font-weight:600;">$${item.price.toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Order Confirmation</title>
</head>
<body style="margin:0; padding:0; background:#f8fafc; font-family:'DM Sans', Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 4px 24px rgba(0,0,0,0.06);">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#1e1b4b,#312e81); padding:32px 40px; text-align:center;">
              <h1 style="color:#ffffff; margin:0; font-size:28px; font-weight:700; letter-spacing:-0.5px;">📚 E-Book</h1>
              <p style="color:#a5b4fc; margin:8px 0 0; font-size:14px;">Your Digital Bookstore</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <div style="background:#f0f4ff; border-radius:12px; padding:16px 20px; margin-bottom:28px; border-left:4px solid #6366f1;">
                <p style="margin:0; color:#4338ca; font-weight:600; font-size:15px;">✅ Payment Successful</p>
                <p style="margin:6px 0 0; color:#6366f1; font-size:13px;">Order <strong>${order.orderNumber}</strong></p>
              </div>

              <p style="color:#374151; font-size:16px; margin-bottom:24px;">
                Hi <strong>${user.name}</strong>,<br/>
                Your order is confirmed and your books are ready to read!
              </p>

              <!-- Books table -->
              <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0; border-radius:12px; overflow:hidden; margin-bottom:24px;">
                <thead>
                  <tr style="background:#f8fafc;">
                    <th style="padding:12px; text-align:left; color:#64748b; font-size:12px; text-transform:uppercase; letter-spacing:0.5px;">Book</th>
                    <th style="padding:12px; text-align:left; color:#64748b; font-size:12px; text-transform:uppercase;">Author</th>
                    <th style="padding:12px; text-align:right; color:#64748b; font-size:12px; text-transform:uppercase;">Price</th>
                  </tr>
                </thead>
                <tbody>${bookListHTML}</tbody>
                <tfoot>
                  <tr style="background:#f0f4ff;">
                    <td colspan="2" style="padding:12px; font-weight:700; color:#1e1b4b;">Total</td>
                    <td style="padding:12px; text-align:right; font-weight:700; color:#4338ca; font-size:16px;">$${order.totalAmount.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>

              <!-- CTA -->
              <div style="text-align:center; margin:32px 0;">
                <a href="${process.env.CLIENT_URL}/library"
                   style="background:linear-gradient(135deg,#6366f1,#7c3aed); color:white; padding:14px 32px; border-radius:12px; text-decoration:none; font-weight:600; font-size:15px; display:inline-block;">
                  📖 Read Your Books Now
                </a>
              </div>

              <p style="color:#94a3b8; font-size:13px; text-align:center;">
                Your books are available instantly in your library.<br/>
                Questions? Reply to this email.
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc; padding:24px 40px; text-align:center; border-top:1px solid #e2e8f0;">
              <p style="color:#94a3b8; font-size:12px; margin:0;">
                © ${new Date().getFullYear()} E-Book Store. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return sendEmail({
    to: user.email,
    subject: `✅ Order Confirmed – ${order.orderNumber} | E-Book`,
    html,
  });
};

// ─── Welcome email ────────────────────────────────────────────────────────────
const sendWelcomeEmail = async ({ user }) => {
  const html = `
<!DOCTYPE html>
<html>
<body style="margin:0; padding:40px 20px; background:#f8fafc; font-family:Arial, sans-serif;">
  <table width="600" cellpadding="0" cellspacing="0" style="margin:0 auto; background:#fff; border-radius:16px; overflow:hidden; box-shadow:0 4px 24px rgba(0,0,0,0.06);">
    <tr>
      <td style="background:linear-gradient(135deg,#1e1b4b,#312e81); padding:32px 40px; text-align:center;">
        <h1 style="color:#fff; margin:0; font-size:28px;">📚 E-Book</h1>
        <p style="color:#a5b4fc; margin:8px 0 0; font-size:14px;">Welcome to your digital library!</p>
      </td>
    </tr>
    <tr>
      <td style="padding:40px;">
        <h2 style="color:#1e1b4b; margin-bottom:16px;">Hi ${user.name}! 👋</h2>
        <p style="color:#475569; line-height:1.7;">
          Welcome to E-Book! Your account is ready. Start browsing thousands of books, build your personal library, and read anywhere with our built-in reader.
        </p>
        <div style="text-align:center; margin:32px 0;">
          <a href="${process.env.CLIENT_URL}/books"
             style="background:linear-gradient(135deg,#6366f1,#7c3aed); color:white; padding:14px 32px; border-radius:12px; text-decoration:none; font-weight:600; display:inline-block;">
            🔍 Browse Books
          </a>
        </div>
      </td>
    </tr>
    <tr>
      <td style="background:#f8fafc; padding:20px 40px; text-align:center; border-top:1px solid #e2e8f0;">
        <p style="color:#94a3b8; font-size:12px; margin:0;">© ${new Date().getFullYear()} E-Book Store.</p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return sendEmail({
    to: user.email,
    subject: '👋 Welcome to E-Book Store!',
    html,
  });
};

// ─── Password reset email ─────────────────────────────────────────────────────
const sendPasswordResetEmail = async ({ user, resetToken }) => {
  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

  const html = `
<!DOCTYPE html>
<html>
<body style="margin:0; padding:40px 20px; background:#f8fafc; font-family:Arial, sans-serif;">
  <table width="600" cellpadding="0" cellspacing="0" style="margin:0 auto; background:#fff; border-radius:16px; overflow:hidden; box-shadow:0 4px 24px rgba(0,0,0,0.06);">
    <tr>
      <td style="background:linear-gradient(135deg,#1e1b4b,#312e81); padding:32px 40px; text-align:center;">
        <h1 style="color:#fff; margin:0; font-size:28px;">📚 E-Book</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:40px;">
        <h2 style="color:#1e1b4b;">Reset Your Password</h2>
        <p style="color:#475569;">Hi ${user.name},</p>
        <p style="color:#475569; line-height:1.7;">
          We received a request to reset your password. Click the button below — this link expires in <strong>10 minutes</strong>.
        </p>
        <div style="text-align:center; margin:32px 0;">
          <a href="${resetUrl}"
             style="background:#ef4444; color:white; padding:14px 32px; border-radius:12px; text-decoration:none; font-weight:600; display:inline-block;">
            🔒 Reset Password
          </a>
        </div>
        <p style="color:#94a3b8; font-size:13px;">
          If you didn't request this, you can safely ignore this email.
        </p>
      </td>
    </tr>
    <tr>
      <td style="background:#f8fafc; padding:20px 40px; text-align:center; border-top:1px solid #e2e8f0;">
        <p style="color:#94a3b8; font-size:12px; margin:0;">© ${new Date().getFullYear()} E-Book Store.</p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return sendEmail({
    to: user.email,
    subject: '🔒 Reset Your E-Book Password',
    html,
  });
};

module.exports = {
  sendEmail,
  sendOrderConfirmation,
  sendWelcomeEmail,
  sendPasswordResetEmail,
};
