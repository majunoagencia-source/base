import { handleBilling } from "./handler.ts";
Deno.serve((request: Request) => handleBilling(request, Deno.env));
