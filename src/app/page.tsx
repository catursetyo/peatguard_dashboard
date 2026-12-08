import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieStore = await cookies();
  const session = await verifySessionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value
  );
  if (!session) {
    redirect("/login");
  }

  return (
    <DashboardClient
      username={session.sub}
      mqttUrl={
        process.env.NEXT_PUBLIC_MQTT_URL || "wss://broker.emqx.io:8084/mqtt"
      }
      topicPrefix={process.env.NEXT_PUBLIC_MQTT_TOPIC_PREFIX || "peatguard"}
      topicGroup={process.env.NEXT_PUBLIC_MQTT_GROUP || "k_6"}
      channelId={process.env.THINGSPEAK_CHANNEL_ID || "3612059"}
    />
  );
}
