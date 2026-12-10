import { Chat } from "./chat";

export default function AskPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">
        Ask the Cellar
      </h1>
      <Chat />
    </div>
  );
}
