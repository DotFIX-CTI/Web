const DATA_LOCAL_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/;

const DATA_COM_FUSO_REGEX = /(?:[zZ]|[+-]\d{2}:?\d{2})$/;

/**
 * Converte a data da API em Date local sem deslocar o dia.
 * A API envia "yyyy-MM-ddTHH:mm:ss" sem fuso; nesse caso o valor é
 * interpretado como horário local. Strings com fuso explícito (Z / ±hh:mm)
 * são convertidas normalmente pelo runtime.
 */
export function formatarDataLocal(dataObj: string): Date {
  if (!dataObj) return new Date(NaN);

  const valor = dataObj.trim();
  if (!valor) return new Date(NaN);

  if (DATA_COM_FUSO_REGEX.test(valor)) {
    return new Date(valor);
  }

  const partes = DATA_LOCAL_REGEX.exec(valor);
  if (partes) {
    const [, ano, mes, dia, hora = "0", minuto = "0", segundo = "0"] = partes;

    return new Date(
      Number(ano),
      Number(mes) - 1,
      Number(dia),
      Number(hora),
      Number(minuto),
      Number(segundo),
    );
  }

  return new Date(valor);
}

export function inicioDoDia(data: Date): Date {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate());
}

/** Identificador único do dia no formato yyyy-mm-dd. */
export function chaveDia(data: Date): string {
  if (Number.isNaN(data.getTime())) return "";

  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${data.getFullYear()}-${mes}-${dia}`;
}

export function ehMesmoDia(a: Date, b: Date): boolean {
  const chave = chaveDia(a);
  return chave !== "" && chave === chaveDia(b);
}

export function formatarData(dataObj: string) {
  const data = formatarDataLocal(dataObj);
  if (Number.isNaN(data.getTime())) return "";

  return data.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatarDataCompleta(data: Date) {
  if (Number.isNaN(data.getTime())) return "";

  return data.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatarHora(dataObj: string) {
  const data = formatarDataLocal(dataObj);
  if (Number.isNaN(data.getTime())) return "";

  return data.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatarDataEHora(dataObj: string) {
  const data = formatarDataLocal(dataObj);
  if (Number.isNaN(data.getTime())) return "";

  return data.toLocaleString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatarHoraData(data: Date) {
  if (Number.isNaN(data.getTime())) return "";

  return data.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function montarDataHoraLocal(data: Date, hora: string) {
  if (Number.isNaN(data.getTime())) return "";

  const [horas = 0, minutos = 0] = hora.split(":").map(Number);
  const dia = new Date(
    data.getFullYear(),
    data.getMonth(),
    data.getDate(),
    horas,
    minutos,
    0,
  );

  const mes = String(dia.getMonth() + 1).padStart(2, "0");
  const diaMes = String(dia.getDate()).padStart(2, "0");
  const horario = formatarHoraData(dia);

  return `${dia.getFullYear()}-${mes}-${diaMes}T${horario}:00`;
}
