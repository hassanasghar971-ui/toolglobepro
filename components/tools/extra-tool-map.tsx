"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

function ExtraSkeleton() {
  return (
    <div className="card space-y-3 p-4">
      <div className="h-5 w-40 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-24 w-full rounded bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}

const WatermarkTool = dynamic(() => import("./WatermarkTool"), {
  loading: () => <ExtraSkeleton />,
});
const FileCryptoTool = dynamic(() => import("./FileCryptoTool"), {
  loading: () => <ExtraSkeleton />,
});

export const EXTRA_TOOL_COMPONENTS: Record<string, ComponentType> = {
  "photo-watermark-maker": WatermarkTool,
  "file-encryptor": FileCryptoTool,
};

export const extraToolComponents = EXTRA_TOOL_COMPONENTS;

export function getExtraToolComponent(slug: string): ComponentType | undefined {
  return EXTRA_TOOL_COMPONENTS[slug];
}

export default EXTRA_TOOL_COMPONENTS;
