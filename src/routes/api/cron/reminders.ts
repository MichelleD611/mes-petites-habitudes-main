import { createFileRoute } from "@tanstack/react-router";

import { isAuthorizedVercelCron } from "@/lib/cron-auth";

export const Route = createFileRoute("/api/cron/reminders")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const secret = process.env["CRON_SECRET"];
        if (!secret) {
          console.error("CRON_SECRET is not configured");
          return Response.json({ error: "Cron is not configured" }, { status: 500 });
        }
        if (!isAuthorizedVercelCron(request.headers.get("authorization"), secret)) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { deliverDueRemindersFromCron } = await import("@/lib/push.server");
        const result = await deliverDueRemindersFromCron();
        return Response.json(result, { status: result.failed > 0 ? 500 : 200 });
      },
    },
  },
});
