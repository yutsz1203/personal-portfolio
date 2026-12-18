"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { books } from "@/content/books";
import { FEATURED_SHELF_BOOK_TITLES } from "@/content/jerseys";
import type { Book } from "@/content/types";
import { cn } from "@/lib/utils";
import { StudyDrawer } from "./StudyDrawer";

interface BooksDrawerProps {
  open: boolean;
  selectedBookTitle: string | null;
  onSelectBook: (title: string | null) => void;
  onClose: () => void;
}

const shelfBooks: Book[] = FEATURED_SHELF_BOOK_TITLES.map((title) =>
  books.find((book) => book.title === title),
).filter((book): book is Book => book !== undefined);

export function BooksDrawer({
  open,
  selectedBookTitle,
  onSelectBook,
  onClose,
}: BooksDrawerProps) {
  return (
    <StudyDrawer
      open={open}
      title="Bookshelf"
      subtitle={`${books.length} books logged · 8 stacked on the desk`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[11px] tracking-wider text-[#b6afa1] uppercase">
            Featured Shelf Volumes
          </p>
          <Link
            href="/books"
            className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#e0a96d] no-underline transition-colors hover:text-[#f0eee6] hover:underline"
          >
            <span>Open full shelf</span>
            <ArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        </div>

        <ul className="space-y-2.5">
          {shelfBooks.map((book) => {
            const isSelected = selectedBookTitle === book.title;
            return (
              <li key={book.title}>
                <button
                  type="button"
                  onClick={() =>
                    onSelectBook(isSelected ? null : book.title)
                  }
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                    isSelected
                      ? "border-[#d97757]/75 bg-[#2a231e]/95"
                      : "border-[#f0eee6]/10 bg-[#1c1815]/80 hover:border-[#f0eee6]/25",
                  )}
                >
                  {book.cover && (
                    <div className="relative h-18 w-12 shrink-0 overflow-hidden rounded border border-[#f0eee6]/15 bg-[#12100e]">
                      <Image
                        src={book.cover.src}
                        alt={book.cover.alt}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-heading text-sm font-medium text-[#f0eee6]">
                        {book.title}
                      </p>
                      <span className="shrink-0 font-mono text-[10px] text-[#e0a96d]">
                        {book.readYear === "reading"
                          ? "Reading"
                          : book.readYear}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#b6afa1]">
                      {book.author}
                    </p>
                    {book.note && (
                      <p className="mt-1 text-xs text-[#d9d3c7]">{book.note}</p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-1">
                      {book.genres.map((genre) => (
                        <span
                          key={genre}
                          className="rounded bg-[#f0eee6]/7 px-1.5 py-0.5 font-mono text-[10px] text-[#b6afa1]"
                        >
                          {genre}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </StudyDrawer>
  );
}
