import { headers } from "next/headers";

export async function assertSameOriginWrite(): Promise<void> {
  const site = (await headers()).get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    throw new Error("Não foi possível salvar. Atualize a página e tente de novo.");
  }
}
