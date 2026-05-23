export async function sendResetEmail(email: string, link: string) {
  console.log("EMAIL SENT TO:", email);
  console.log("RESET LINK:", link);

  // later replace with nodemailer / resend / SES
}