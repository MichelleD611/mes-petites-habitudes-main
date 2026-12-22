import { registerWorkflows } from "@lovable.dev/workflows-sdk";

import { deviceReminder } from "./device-reminder";

export default registerWorkflows({ workflows: [deviceReminder] });
