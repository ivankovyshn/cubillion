import GameClient from "@/components/GameClient";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-5">
      <GameClient />
    </main>
  );
}
