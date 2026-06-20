"use client";

import { cn } from "@/lib/utils";
import { AVATAR_PRESETS } from "@/lib/child-ai-library/avatars";
import { CheckCircle } from "lucide-react";

type AvatarPickerProps = {
  value: string;
  onChange: (avatarId: string) => void;
  primaryColor?: string;
};

export function AvatarPicker({ value, onChange, primaryColor }: AvatarPickerProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {AVATAR_PRESETS.map((avatar) => {
        const isSelected = value === avatar.id;
        const previewColor = primaryColor ?? avatar.previewColor;

        return (
          <button
            key={avatar.id}
            type="button"
            onClick={() => onChange(avatar.id)}
            className={cn(
              "relative p-4 rounded-xl border text-center transition-all",
              isSelected
                ? "border-purple-500 bg-purple-500/10 ring-2 ring-purple-500/30"
                : "border-white/5 hover:border-white/20 bg-white/2"
            )}
          >
            {isSelected && (
              <CheckCircle className="absolute top-2 right-2 w-4 h-4 text-purple-400" />
            )}

            <div
              className={cn(
                "w-14 h-14 mx-auto rounded-xl flex items-center justify-center text-2xl mb-2 transition-transform",
                isSelected && "scale-110"
              )}
              style={{
                background: `linear-gradient(135deg, ${previewColor}40, ${previewColor}15)`,
                boxShadow: isSelected ? `0 0 20px ${previewColor}40` : undefined,
              }}
            >
              {avatar.icon}
            </div>

            <div className="text-white text-xs font-medium">{avatar.label}</div>
            <div className="text-gray-500 text-[10px] mt-0.5 line-clamp-2">{avatar.description}</div>
          </button>
        );
      })}
    </div>
  );
}
