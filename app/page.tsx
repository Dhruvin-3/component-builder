"use client";

import { useState, useEffect, useRef } from "react";
import ChatSidebar from "@/components/ChatSidebar";
import RightPanel, { PanelView } from "@/components/RightPanel";
import { deleteChatHistory } from "@/lib/chatStorage";
import { SavedComponent } from "@/lib/types";

const STORAGE_KEY = "component-builder-saved";

export default function Home() {
  const [savedComponents, setSavedComponents] = useState<SavedComponent[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panelView, setPanelView] = useState<PanelView>("code");
  const hasHydratedRef = useRef(false);

  useEffect(() => {
        let cancelled = false;
        queueMicrotask(() => {
          if (cancelled) return;
          try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
              const parsed: SavedComponent[] = JSON.parse(stored);
              setSavedComponents(parsed);
              if (parsed.length > 0) setSelectedId(parsed[0].id);
            }
          } catch {
            localStorage.removeItem(STORAGE_KEY);
          } finally {
            hasHydratedRef.current = true;
          }
      });
  return () => {
    cancelled = true;
  };
}, []);

useEffect(() => {
  if (!hasHydratedRef.current) return;
  if (savedComponents.length > 0) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedComponents));
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
}, [savedComponents]);

function handleCodeGenerated(
  code: string,
  name: string,
  prompt: string,
  updateId?: string
): string {
  if (updateId) {
    setSavedComponents((prev) =>
      prev.map((c) =>
        c.id === updateId
          ? {
            ...c,
            code,
            componentName: name,
            prompt: `${c.prompt} → ${prompt}`,
          }
          : c
      )
    );
    setSelectedId(updateId);
    setPanelView("code");
    return updateId;
  }

  const newComponent: SavedComponent = {
    id: crypto.randomUUID(),
    prompt,
    componentName: name,
    code,
    createdAt: new Date().toISOString(),
  };
  setSavedComponents((prev) => [newComponent, ...prev]);
  setSelectedId(newComponent.id);
  setPanelView("code");
  return newComponent.id;
}

function handleSelect(id: string) {
  setSelectedId(id);
  setPanelView("code");
}

function handleDelete(id: string) {
  deleteChatHistory(id);
  setSavedComponents((prev) => {
    const next = prev.filter((c) => c.id !== id);
    if (selectedId === id) {
      setSelectedId(next.length > 0 ? next[0].id : null);
    }
    return next;
  });
}

function handleCodeChange(id: string, code: string, componentName: string) {
  setSavedComponents((prev) =>
    prev.map((c) => (c.id === id ? { ...c, code, componentName } : c))
  );
}

return (
  <main className="flex h-screen bg-background overflow-hidden">
    <ChatSidebar
      selectedComponent={
        savedComponents.find((c) => c.id === selectedId) ?? null
      }
      selectedId={selectedId}
      onCodeGenerated={handleCodeGenerated}
    />
    <RightPanel
      savedComponents={savedComponents}
      selectedId={selectedId}
      view={panelView}
      onViewChange={setPanelView}
      onSelect={handleSelect}
      onDelete={handleDelete}
      onCodeChange={handleCodeChange}
    />
  </main>
);
}
