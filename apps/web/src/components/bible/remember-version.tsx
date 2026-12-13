"use client";

import { useEffect } from "react";

import { useVersions } from "@/components/bible/versions-context";
import { parseVersion, versionCookie } from "@/lib/bible/remember";

/**
 * Remembers the Bible being read, so /bible opens in it next time. A preference cookie set in the
 * browser, so no request is made. Does nothing for a version that is not available.
 */
export function RememberVersion({ id }: { id: string }) {
  const versions = useVersions();
  useEffect(() => {
    if (parseVersion(id, versions) === id)
      document.cookie = versionCookie(id, location.protocol === "https:");
  }, [id, versions]);
  return null;
}
