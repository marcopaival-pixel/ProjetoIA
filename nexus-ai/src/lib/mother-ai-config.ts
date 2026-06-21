export type MotherAvatarConfig = {
  showWrittenResponse?: boolean;
  url?: string | null;
  primaryColor?: string;
  accentColor?: string;
  avatarMode?: "orbital" | "human";
};

export function parseMotherAvatarConfig(config: unknown): MotherAvatarConfig {
  if (config && typeof config === "object" && !Array.isArray(config)) {
    return config as MotherAvatarConfig;
  }
  return {};
}
