"use client";

import { useEffect, useState } from "react";
import { applyFirstPublicationDates, fetchFirstPublicationDates, firstPublicationId } from "@/contents/updates/first-publication";
import type { UpdateItem } from "@/contents/updates/types";

export function useFirstPublicationDates(items: UpdateItem[]): UpdateItem[] {
  const [dates, setDates] = useState<ReadonlyMap<string, string>>(() => new Map());
  const key = items.flatMap((item) => {
    const id = firstPublicationId(item);
    return id && !item.date ? [id] : [];
  }).sort().join(",");
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 6000);
    void fetchFirstPublicationDates(window.location.origin, key.split(","), controller.signal)
      .then((result) => {
        if (!controller.signal.aborted && result.size) setDates(previous => new Map([...previous, ...result]));
      }).finally(() => window.clearTimeout(timeout));
    return () => { controller.abort(); window.clearTimeout(timeout); };
  }, [key]);
  return applyFirstPublicationDates(items, dates);
}
