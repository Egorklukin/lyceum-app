import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.lyceum.app",
  appName: "lyceumApp",
  webDir: "dist",
  android: {
    allowMixedContent: true,
  },
};

export default config;
