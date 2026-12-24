"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Studio } from "@/components/Studio";
export default function StudioPage() {
  const [client] = useState(() => new QueryClient());
  return <QueryClientProvider client={client}><Studio /></QueryClientProvider>;
}
