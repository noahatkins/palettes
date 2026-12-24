import Solver from "@/app/components/Solver";
import {settingsFromParams} from "@/lib/theme";

export default async function Page({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  return <Solver initial={settingsFromParams(await searchParams)} />;
}
