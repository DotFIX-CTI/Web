import { Funcionario } from "./funcionario";

const CLAIM_ID =
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier";
const CLAIM_NOME =
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name";
const CLAIM_EMAIL =
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress";

function decodificarPayload(token: string): Record<string, unknown> | null {
  try {
    const payloadBase64 = token.split(".")[1];
    if (!payloadBase64) return null;

    const base64 = payloadBase64.replace(/-/g, "+").replace(/_/g, "/");
    const padding = (4 - (base64.length % 4)) % 4;
    const bytes = Uint8Array.from(atob(base64 + "=".repeat(padding)), (char) =>
      char.charCodeAt(0),
    );
    const json = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const payload: unknown = JSON.parse(json);

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return null;
    }

    return payload as Record<string, unknown>;
  } catch {
    return null;
  }
}

function lerClaim(
  payload: Record<string, unknown>,
  chave: string,
): string | undefined {
  const valor = payload[chave];
  return typeof valor === "string" ? valor : undefined;
}

export function extrairFuncionarioDoToken(token: string): Funcionario | null {
  const payload = decodificarPayload(token);
  if (!payload) return null;

  const idTexto = lerClaim(payload, CLAIM_ID) ?? lerClaim(payload, "sub");
  const email = lerClaim(payload, CLAIM_EMAIL);
  const nome = lerClaim(payload, CLAIM_NOME);

  const id = Number(idTexto);
  if (!Number.isFinite(id) || id <= 0 || !email) return null;

  return {
    funcionarioID: id,
    nome: nome ?? "",
    email,
  };
}

export function tokenExpirado(token: string): boolean {
  const payload = decodificarPayload(token);
  const exp = payload?.exp;

  if (typeof exp !== "number") return false;

  return exp * 1000 <= Date.now();
}
