import africastalking from "africastalking";
import dotenv from "dotenv";

dotenv.config();

const africasTalking = africastalking({
  apiKey: process.env.AT_API_KEY,
  username: process.env.AT_USERNAME
});

const sms = africasTalking.SMS;

export default async function sendSMS({ phoneNumber, message }) {
  try {
    const result = await sms.send({
      to: [phoneNumber],
      message
    });
    console.log("✅ SMS sent:", result);
  } catch (error) {
    console.error("❌ SMS error:", error);
  }
}
