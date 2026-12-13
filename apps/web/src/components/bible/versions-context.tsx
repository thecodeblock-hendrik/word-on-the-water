"use client";

import { createContext, type ReactNode, useContext } from "react";

import { type BibleVersion, VERSIONS } from "@/lib/bible/versions";

const Versions = createContext<readonly BibleVersion[]>(VERSIONS);

/** Hands the server's version list (which Bibles are on) to the pickers below it. */
export function VersionsProvider({
  versions,
  children,
}: {
  versions: readonly BibleVersion[];
  children: ReactNode;
}) {
  return <Versions value={versions}>{children}</Versions>;
}

export const useVersions = () => useContext(Versions);
