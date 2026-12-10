"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function AdminLegacyLink() {
  const router = useRouter();
  useEffect(() => {
    const hash = window.location.hash;
    if (hash === "#enquiries") router.replace("/admin?view=enquiries#enquiries");
    if (hash === "#taxonomy") router.replace("/admin?view=categories#taxonomy");
  }, [router]);
  return null;
}
