interface AvatarIniciaisProps {
  nome: string;
  size?: number;
  fill?: boolean;
  className?: string;
}

// Primeiro + último nome: "Guilherme Vieira Molina" -> "GM"
export function obterIniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);

  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].charAt(0).toUpperCase();

  return (
    partes[0].charAt(0) + partes[partes.length - 1].charAt(0)
  ).toUpperCase();
}

// Cor estável por nome, para diferenciar avatares sem foto
function corFundo(nome: string): string {
  let hash = 0;
  for (let i = 0; i < nome.length; i++) {
    hash = (hash * 31 + nome.charCodeAt(i)) % 360;
  }
  return `hsl(${hash}, 55%, 38%)`;
}

export default function AvatarIniciais({
  nome,
  size = 32,
  fill = false,
  className = "",
}: AvatarIniciaisProps) {
  return (
    <span
      className={fill ? className : `user ${className}`}
      title={nome}
      aria-label={`Avatar de ${nome}`}
      style={{
        ...(fill
          ? {
              position: "absolute",
              inset: 0,
              fontSize: "2.5rem",
            }
          : {
              width: size,
              height: size,
              fontSize: Math.max(10, Math.round(size * 0.42)),
            }),
        display: fill ? "flex" : "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        background: corFundo(nome),
        color: "var(--white)",
        fontWeight: 600,
        lineHeight: 1,
        userSelect: "none",
      }}
    >
      {obterIniciais(nome)}
    </span>
  );
}
