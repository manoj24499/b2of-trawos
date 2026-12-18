import { isProductionRuntime } from "@/lib/isProduction";

/** TESTING ONLY. SMS_PROVIDER=demo sends nothing and shows each login code on screen, so anyone who knows a registered number can sign in as that parent. Never use with real families. */
export const isDemoSms = () => process.env.SMS_PROVIDER === "demo";
/** Whether OTP responses may carry the code back to the screen. */
export const showCodeOnScreen = () => isDemoSms() || !isProductionRuntime();

// Provider is chosen by SMS_PROVIDER. "console" logs the message (development only).
// Real providers (MSG91, Twilio, ...) plug in here once an account and DLT template exist.
export async function sendSms(mobile: string, text: string): Promise<void> {
  const provider = process.env.SMS_PROVIDER || "console";
  if (provider === "demo") return;
  if (provider === "console") {
    if (isProductionRuntime()) throw new Error("SMS_PROVIDER is not configured for production");
    console.log(`[sms:console] to ${mobile}: ${text}`);
    return;
  }
  throw new Error(`SMS provider "${provider}" is not implemented yet`);
}

export const otpMessage = (code: string) => `${code} is your Little Scholars verification code. It expires in 5 minutes. Do not share it.`;
