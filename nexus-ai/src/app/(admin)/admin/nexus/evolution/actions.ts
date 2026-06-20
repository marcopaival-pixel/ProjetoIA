"use server";

import { revalidatePath } from "next/cache";

const GATEWAY_URL = process.env.GATEWAY_URL || "http://gateway:8000";

export async function processSuggestionAction(id: string, action: "approve" | "reject" | "test") {
  try {
    const res = await fetch(`${GATEWAY_URL}/api/evolution/suggestions/${id}/action`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action }),
    });
    
    if (!res.ok) {
      throw new Error(`Failed to process action: ${res.statusText}`);
    }
    
    // Revalidate the page to refresh the list
    revalidatePath("/admin/nexus/evolution");
    return { success: true };
  } catch (error) {
    console.error("Error processing suggestion:", error);
    return { success: false, error: "Failed to connect to gateway" };
  }
}
