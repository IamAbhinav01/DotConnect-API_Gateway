interface WelcomeEmailParams {
  username: string
  workspaceName: string
  workspaceUrl: string
}

export function buildWorkspaceWelcomeEmail({
  username,
  workspaceName,
  workspaceUrl,
}: WelcomeEmailParams): { subject: string; text: string; html: string } {
  const safeName = username || 'there'
  const subject = `Welcome to ${workspaceName} on DotConnect`

  const text = `Hi ${safeName},\n\nYou've been added to the "${workspaceName}" workspace on DotConnect.\nOpen your board here: ${workspaceUrl}\n\n— DotConnect`

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#f5efe6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f1a14;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background-color:#fffdf9;border:1px solid #e2d8c8;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px rgba(60,35,10,0.08);">
          
          <!-- Header -->
          <tr>
            <td style="padding:28px 32px 20px 32px;border-bottom:1px dashed #e2d8c8;">
              <span style="display:inline-block;background-color:#ffe94a;color:#5a4d00;font-weight:800;font-size:13px;padding:4px 10px;border-radius:6px;letter-spacing:0.04em;">
                DOTCONNECT
              </span>
              <h1 style="margin:16px 0 0 0;font-size:24px;line-height:32px;font-weight:800;color:#1f1a14;">
                Welcome to ${workspaceName}!
              </h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:24px 32px;">
              <p style="margin:0 0 14px 0;font-size:15px;line-height:24px;color:#3b342a;">
                Hi <strong>${safeName}</strong>,
              </p>
              <p style="margin:0 0 22px 0;font-size:15px;line-height:24px;color:#3b342a;">
                You're now a member of the <strong>${workspaceName}</strong> board. Jump in to browse channels, collaborate with your team, and start messaging.
              </p>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="border-radius:10px;background-color:#0f766e;">
                    <a href="${workspaceUrl}" target="_blank" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">
                      Open ${workspaceName} &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:16px 32px 24px 32px;border-top:1px dashed #e2d8c8;background-color:#faf6ef;">
              <p style="margin:0;font-size:12px;line-height:18px;color:#7c7761;">
                If the button doesn't work, copy and paste this link:<br />
                <a href="${workspaceUrl}" style="color:#0f766e;word-break:break-all;">${workspaceUrl}</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim()

  return { subject, text, html }
}
