import { useState } from "react";
import { QueryClient } from "@tanstack/react-query";

export function useStudioScreen() {
  const [client] = useState(() => new QueryClient());
  return { client };
}
