import { Suspense } from "react";
import type { Metadata } from "next";
import { AskChat } from "@/components/AskChat";
import { LogoMark } from "@/components/Logo";
import { Skeleton } from "@/components/SectionCard";
import { getViewer } from "../_lib/viewer";
import { suggestionsFor } from "./suggestions";

export const metadata: Metadata = { title: "Ask Tamra" };

export default function AskPage() {
  return (
    <Suspense fallback={<AskSkeleton />}>
      <Ask />
    </Suspense>
  );
}

async function Ask() {
  // Every signed-in role may open the chat; what it can answer is limited on the server by role.
  const profile = await getViewer();
  const suggestions = suggestionsFor(profile);
  return (
    <AskChat
      suggestions={suggestions}
      intro={
        <header className="pb-6 pt-6 sm:pb-7 sm:pt-7">
          <p className="mb-2 flex items-center gap-1.5 text-secondary font-medium text-accent">
            <LogoMark size={18} />
            Ask Tamra
          </p>
          <h1 className="max-w-[26ch] text-balance font-serif text-[28px] font-normal leading-[1.18] tracking-[-0.01em] sm:text-lede">
            Ask a question about the business in plain words.
          </h1>
          <p className="mt-3 max-w-[60ch] text-secondary text-muted">
            Answers come only from the data your role can see, and Tamra shows which figures it looked at.
          </p>
        </header>
      }
    />
  );
}

function AskSkeleton() {
  return (
    <div role="status" aria-label="Loading Ask Tamra" className="max-w-[70ch] pt-6">
      <Skeleton className="h-5 max-w-[120px]" />
      <Skeleton className="mt-3 h-10 max-w-[560px]" />
      <Skeleton className="mt-8 h-[220px]" />
    </div>
  );
}
