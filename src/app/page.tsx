import { Suspense } from "react";
import { SquareKanbanIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskBoardSection } from "./_components/TaskBoardSection";

// DB の読み込み中に出す、ボードと同じ形の骨組み
function BoardSkeleton() {
  return (
    <div role="status" aria-label="読み込み中" className="grid items-start gap-6 lg:grid-cols-[18rem_1fr]">
      <Skeleton className="h-80 rounded-xl" />
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((column) => (
          <div key={column} className="flex flex-col gap-3 rounded-2xl bg-muted/60 p-3">
            <Skeleton className="h-5 w-20 bg-foreground/10" />
            <Skeleton className="h-20 rounded-xl bg-foreground/5" />
            <Skeleton className="h-16 rounded-xl bg-foreground/5" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:py-12">
      <header className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <SquareKanbanIcon className="size-5" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">タスクボード</h1>
          <p className="text-sm text-muted-foreground">やることを状態ごとに整理しましょう</p>
        </div>
      </header>
      <Suspense fallback={<BoardSkeleton />}>
        <TaskBoardSection />
      </Suspense>
    </main>
  );
}
