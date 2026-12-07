export function montarLinkEmail(email?: string | null): string | null {
  const destinatario = email?.trim();
  return destinatario ? `mailto:${destinatario}` : null;
}

export function montarLinkWhatsapp(
  telefone?: string | null,
  nomeCliente?: string | null,
): string | null {
  const digitos = (telefone ?? "").replace(/\D/g, "").replace(/^0+/, "");
  if (!digitos) return null;

  const semPais =
    digitos.length > 11 && digitos.startsWith("55")
      ? digitos.slice(2)
      : digitos;

  const mensagem = encodeURIComponent(
    `Olá, ${nomeCliente?.trim() || "cliente"}! Nós da DotFIX queremos entrar em contato com você(s)`,
  );

  return `https://wa.me/55${semPais}?text=${mensagem}`;
}
