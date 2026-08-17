"use client";

import { useServerInsertedHTML } from "next/navigation";
import { createCache, extractStyle, StyleProvider } from "@ant-design/cssinjs";
import { useState } from "react";

/**
 * Bắt buộc cho antd v5 + Next.js App Router: đảm bảo CSS-in-JS của antd
 * được inject đúng lúc SSR, tránh FOUC (flash of unstyled content).
 */
export default function AntdRegistry({ children }: { children: React.ReactNode }) {
  const [cache] = useState(() => createCache());
  useServerInsertedHTML(() => (
    <style id="antd" dangerouslySetInnerHTML={{ __html: extractStyle(cache, true) }} />
  ));
  return <StyleProvider cache={cache}>{children}</StyleProvider>;
}
