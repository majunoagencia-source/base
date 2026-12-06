import { handleAnalytics } from "./handler.ts";
Deno.serve((request: Request) => handleAnalytics(request, Deno.env));
