import { getAllGames } from "@/lib/db";
import HomeView from "@/components/HomeView";

export const dynamic = "force-dynamic";

export default function Home() {
  const games = getAllGames();
  return <HomeView games={games} />;
}
