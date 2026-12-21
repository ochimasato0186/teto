"use client";
import Arena from "@/components/Arena";
import { useGame } from "@/hooks/useGame";
export default function Home(){ const game = useGame(); return <Arena game={game} />; }
