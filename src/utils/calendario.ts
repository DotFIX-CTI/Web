export type DiaCalendario = {
  dia: number;
  mesAtual: boolean;
  vazio?: boolean;
  data: Date | null;
};

export const Semana = {
  domingo: "dom",
  segunda: "seg",
  terca: "ter",
  quarta: "qua",
  quinta: "qui",
  sexta: "sex",
  sabado: "sab",
} as const;

export type StatusType = keyof typeof Semana;

const NOMES_DIAS: Record<number, StatusType> = {
  0: "domingo",
  1: "segunda",
  2: "terca",
  3: "quarta",
  4: "quinta",
  5: "sexta",
  6: "sabado",
};

const TOTAL_SEMANAS = 6;

function inicioDaSemana(data: Date): Date {
  // Grade começa no domingo (getDay() === 0).
  return new Date(
    data.getFullYear(),
    data.getMonth(),
    data.getDate() - data.getDay(),
  );
}

/** Semanas do mês (domingo a sábado), sempre com 6 linhas. */
export function obterSemanasDoMes(ano: number, mes: number): DiaCalendario[][] {
  const primeiroDiaMes = new Date(ano, mes, 1);
  const inicioGrade = inicioDaSemana(primeiroDiaMes);

  const semanas: DiaCalendario[][] = [];
  const cursor = new Date(inicioGrade);

  for (let s = 0; s < TOTAL_SEMANAS; s += 1) {
    const semana: DiaCalendario[] = [];

    for (let i = 0; i < 7; i += 1) {
      semana.push({
        dia: cursor.getDate(),
        mesAtual: cursor.getMonth() === mes && cursor.getFullYear() === ano,
        data: new Date(cursor),
      });
      cursor.setDate(cursor.getDate() + 1);
    }

    semanas.push(semana);
  }

  return semanas;
}

export function obterDiasDoMesPorSemana(
  ano: number,
  mes: number,
): Record<StatusType, DiaCalendario[]> {
  const colunas: Record<StatusType, DiaCalendario[]> = {
    domingo: [],
    segunda: [],
    terca: [],
    quarta: [],
    quinta: [],
    sexta: [],
    sabado: [],
  };

  for (const semana of obterSemanasDoMes(ano, mes)) {
    semana.forEach((item, indice) => {
      const chave = NOMES_DIAS[indice];
      colunas[chave].push(item);
    });
  }

  return colunas;
}
