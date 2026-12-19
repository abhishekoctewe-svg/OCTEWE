import "server-only";

export function signInEmail(code: string, method: "password" | "google") {
  if (!/^[0-9]{6}$/.test(code)) throw new Error("Invalid sign-in code.");
  const action = method === "google" ? "Google sign-in" : "sign-in";
  const title = `Verify your Octewe ${action}`;
  const instruction = `Enter this code to finish your Octewe ${action}.`;
  const expiry = "This code expires in five minutes.";
  const security = "If you didn’t request this code, you can ignore this email. Never share your code.";
  return {
    subject: "Your Octewe sign-in code",
    text: `${instruction}\n\n${code}\n\n${expiry}\n\n${security}\n\nTeam Octewe`,
    html: `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#F2F4F6;color:#20242A;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#F2F4F6">
<tr><td align="center" style="padding:28px 12px;">
<!--[if mso]><table role="presentation" width="540" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#FFFFFF" style="max-width:540px;background:#FFFFFF;border:1px solid #CBD0D6;border-radius:12px;">
<tr><td style="padding:28px 24px;">
<p style="margin:0 0 24px;color:#20242A;font-size:27px;line-height:1;font-weight:bold;letter-spacing:-1px;">octewe</p>
<h1 style="margin:0 0 10px;color:#20242A;font-size:24px;line-height:1.25;">${title}</h1>
<p style="margin:0 0 20px;color:#4D555D;font-size:16px;line-height:1.55;">${instruction}</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#20242A" style="background:#20242A;border-radius:8px;">
<tr><td align="center" style="padding:18px 8px;color:#FFFFFF;">
<p style="margin:0 0 6px;font-size:14px;line-height:1.4;">One-time code</p>
<p dir="ltr" style="margin:0;color:#FFFFFF;font-size:32px;line-height:1.3;font-weight:bold;letter-spacing:4px;">${code}</p>
</td></tr></table>
<p style="margin:18px 0 0;color:#4D555D;font-size:15px;line-height:1.55;">${expiry}</p>
<p style="margin:8px 0 0;color:#4D555D;font-size:15px;line-height:1.55;">${security}</p>
<p style="margin:21px 0 0;color:#20242A;font-size:15px;line-height:1.55;font-weight:bold;">Team Octewe</p>
</td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body></html>`,
  };
}
