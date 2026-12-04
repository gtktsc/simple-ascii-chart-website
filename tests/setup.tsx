import React, { useEffect, useRef } from "react";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { installBrowserShims, resetBrowserState } from "@pixxl-tools/components/testing";

vi.mock("@pixxl-tools/components/css/core.css", () => ({}));
vi.mock("@pixxl-tools/components/css/site.css", () => ({}));
vi.mock("@pixxl-tools/components/css/docs.css", () => ({}));
vi.mock("@pixxl-tools/components/css/document.css", () => ({}));
vi.mock("next/font/google", () => ({
  Inter: () => ({ className: "inter", variable: "font-inter" }),
}));

vi.mock("next/image", () => ({
  default: ({
    alt,
    priority: _priority,
    unoptimized: _unoptimized,
    ...props
  }: {
    alt: string;
    priority?: boolean;
    unoptimized?: boolean;
    [key: string]: unknown;
  }) => React.createElement("img", { alt, ...props }),
}));

vi.mock("next/link", () => ({
  default: React.forwardRef<
    HTMLAnchorElement,
    React.AnchorHTMLAttributes<HTMLAnchorElement> & { prefetch?: boolean }
  >(function Link({ prefetch: _prefetch, ...props }, ref) {
    return <a ref={ref} {...props} />;
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  redirect: vi.fn((location: string) => {
    throw new Error(`NEXT_REDIRECT:${location}`);
  }),
  usePathname: () => window.location.pathname,
  useRouter: () => ({ push: vi.fn() }),
  // Tests override it to model a client-side navigation, where Next already
  // holds the destination query while window.location still has the old one.
  useSearchParams: vi.fn(() => new URLSearchParams(window.location.search)),
}));

vi.mock("next/dynamic", () => ({
  default: (loader: () => Promise<{ default: React.ComponentType<unknown> }>) => {
    const LazyComponent = React.lazy(loader);

    return function DynamicComponent(props: unknown) {
      return (
        <React.Suspense fallback={null}>
          <LazyComponent {...(props as object)} />
        </React.Suspense>
      );
    };
  },
}));

vi.mock("monaco-editor", () => ({
  KeyCode: { KeyM: 43, KeyS: 83 },
  KeyMod: { CtrlCmd: 2048, Shift: 1024, WinCtrl: 256 },
}));

vi.mock("@monaco-editor/react", () => {
  // Every editor handed to `onMount`, for tests that inspect commands/options.
  const mountedEditors: Array<{
    addCommand: ReturnType<typeof vi.fn>;
    updateOptions: ReturnType<typeof vi.fn>;
  }> = [];

  function MonacoEditor({
    defaultValue = "",
    onMount,
    options,
  }: {
    defaultValue?: string;
    onMount?: (editor: {
      addCommand: (shortcut: number, callback: () => void | Promise<void>) => void;
      getAction: () => { run: () => Promise<void> };
      getDomNode: () => HTMLDivElement | null;
      getValue: () => string;
      updateOptions: (options: Record<string, unknown>) => void;
    }) => void;
    options?: { ariaLabel?: string };
  }) {
    const editorRef = useRef<HTMLDivElement>(null);
    const valueRef = useRef(defaultValue);

    useEffect(() => {
      const editor = {
        addCommand: vi.fn(),
        getAction: () => ({ run: vi.fn(async () => undefined) }),
        getDomNode: () => editorRef.current,
        getValue: () => valueRef.current,
        updateOptions: vi.fn(),
      };
      mountedEditors.push(editor);
      onMount?.(editor);
    }, [onMount]);

    return (
      <div ref={editorRef}>
        <textarea
          aria-label={options?.ariaLabel ?? "Monaco editor"}
          defaultValue={defaultValue}
          onChange={(event) => {
            valueRef.current = event.target.value;
          }}
        />
      </div>
    );
  }

  return {
    default: MonacoEditor,
    loader: { config: vi.fn() },
    mountedEditors,
  };
});

// Browser stand-ins for the jsdom suites (matchMedia, layout observers,
// scrolling); node-environment suites (the share image route renders with
// next/og's WebAssembly) skip them.
if (typeof window !== "undefined") {
  installBrowserShims();

  afterEach(() => {
    cleanup();
    // Storage, every cookie (the theme ones included) and the theme attributes.
    resetBrowserState();
    window.history.pushState({}, "", "/");
  });

  window.requestAnimationFrame = (callback) => window.setTimeout(callback, 0);
  window.cancelAnimationFrame = (handle) => window.clearTimeout(handle);
}
