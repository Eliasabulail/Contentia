"use client";
import { QueryClientProvider } from "@tanstack/react-query";
import { Studio } from "@/components/Studio";
import { useStudioScreen } from "./useStudioScreen";

export function StudioScreen() {
  const { client } = useStudioScreen();
  return (
    <QueryClientProvider client={client}>
      <Studio />
    </QueryClientProvider>
  );
}
