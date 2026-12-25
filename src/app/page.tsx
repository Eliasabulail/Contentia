import { HomeScreen } from "@/screens/HomeScreen";

export default function Home({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  return <HomeScreen searchParams={searchParams} />;
}
