"use client";
import { useEffect } from "react";
import { recordRecent } from "@/lib/recent";

export default function PlayTracker({ slug }: { slug: string }) {
  useEffect(() => {
    recordRecent(slug);
  }, [slug]);
  return null;
}
