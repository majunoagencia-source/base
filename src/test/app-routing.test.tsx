import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});

// Regression: the production repository previously had no /conta route.
describe("Consolidated BASE routes", () => {
  it.each([
    "/conta",
    "/admin",
    "/membros",
    "/gestao",
    "/editor-culinario",
    "/compras",
    "/academia",
    "/biblioteca",
    "/ferramentas",
    "/clube",
  ])("registers %s in the production route tree", (url) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(url).at(-1)?.pathname).toBe(url);
    expect(router.matchRoutes(url).at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
