import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import vm from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const requireDependency = createRequire(import.meta.url);

function loadSource(relativePath, mocks = {}, cache = new Map()) {
  const filename = path.resolve(root, relativePath);
  if (cache.has(filename)) return cache.get(filename).exports;

  const compiledModule = { exports: {} };
  cache.set(filename, compiledModule);
  const code = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;

  const loadDependency = (id) => {
    if (Object.hasOwn(mocks, id)) return mocks[id];
    if (id.endsWith(".css")) return {};
    if (!id.startsWith(".") && !id.startsWith("@/")) {
      return requireDependency(id);
    }
    const base = id.startsWith("@/")
      ? path.join(root, "src", id.slice(2))
      : path.resolve(path.dirname(filename), id);
    const dependency = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.tsx`]
      .find((candidate) => existsSync(candidate) && path.extname(candidate));
    if (!dependency) throw new Error(`Módulo não encontrado: ${id}`);
    return loadSource(dependency, mocks, cache);
  };

  vm.runInNewContext(code, {
    exports: compiledModule.exports,
    module: compiledModule,
    require: loadDependency,
    console,
    process,
    atob,
    TextDecoder,
    Uint8Array,
    Date,
    Error,
  }, { filename });
  return compiledModule.exports;
}

function createHookHarness(initialStates = {}) {
  const states = [];
  const refs = [];
  let stateIndex = 0;
  let refIndex = 0;
  let changed = false;

  const hooks = {
    useState(initial) {
      const index = stateIndex++;
      if (!Object.hasOwn(states, index)) {
        states[index] = Object.hasOwn(initialStates, index)
          ? initialStates[index]
          : typeof initial === "function" ? initial() : initial;
      }
      return [states[index], (value) => {
        const next = typeof value === "function" ? value(states[index]) : value;
        if (!Object.is(next, states[index])) changed = true;
        states[index] = next;
      }];
    },
    useRef(initial) {
      const index = refIndex++;
      return refs[index] ??= { current: initial };
    },
    useCallback: (callback) => callback,
    useMemo: (factory) => factory(),
    useEffect: () => {},
  };

  return {
    hooks,
    render(callback) {
      let result;
      let attempts = 0;
      do {
        if (++attempts > 10) throw new Error("Renderização não estabilizou.");
        changed = false;
        stateIndex = 0;
        refIndex = 0;
        result = callback();
      } while (changed);
      return result;
    },
  };
}

function createToken(payload) {
  return `header.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.signature`;
}

const claims = {
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier": "1",
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress": "teste@example.invalid",
};

for (const nome of ["Maria", "João Gonçalves", "Érica 日本語"]) {
  test(`JWT preserva o nome ${nome}`, () => {
    const { extrairFuncionarioDoToken } = loadSource("src/api/auth.ts");
    const token = createToken({
      ...claims,
      "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name": nome,
    });
    assert.equal(extrairFuncionarioDoToken(token)?.nome, nome);
  });
}

test("JWT inválido não produz funcionário", () => {
  const { extrairFuncionarioDoToken } = loadSource("src/api/auth.ts");
  assert.equal(extrairFuncionarioDoToken("token-inválido"), null);
  assert.equal(extrairFuncionarioDoToken(createToken({ sub: "0" })), null);
});

test("JWT distingue tokens ativos e expirados", () => {
  const { tokenExpirado } = loadSource("src/api/auth.ts");
  const now = Math.floor(Date.now() / 1000);
  assert.equal(tokenExpirado(createToken({ exp: now - 60 })), true);
  assert.equal(tokenExpirado(createToken({ exp: now + 60 })), false);
});

const Input = loadSource("src/components/input/index.tsx").default;

for (const textarea of [false, true]) {
  test(`Input aplica required em ${textarea ? "textarea" : "input"}`, () => {
    const html = renderToStaticMarkup(React.createElement(Input, {
      label: "Obrigatório", required: true, textarea,
    }));
    const tag = textarea ? "textarea" : "input";
    assert.match(html, new RegExp(`<${tag}[^>]*\\brequired=""`));
  });
}

test("Input opcional não recebe required", () => {
  const html = renderToStaticMarkup(React.createElement(Input, { label: "Opcional" }));
  assert.doesNotMatch(html, /<input[^>]*\brequired=/);
});

test("Inputs com rótulos iguais recebem IDs distintos e associados", () => {
  const html = renderToStaticMarkup(React.createElement("div", null,
    React.createElement(Input, { label: "Nome" }),
    React.createElement(Input, { label: "Nome" }),
  ));
  const ids = [...html.matchAll(/<input[^>]*id="([^"]+)"/g)].map((match) => match[1]);
  const labels = [...html.matchAll(/<label[^>]*for="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, 2);
  assert.deepEqual(labels, ids);
});

test("Input preserva ID explícito na associação do rótulo", () => {
  const html = renderToStaticMarkup(React.createElement(Input, { label: "Nome", id: "cliente" }));
  assert.match(html, /<label[^>]*for="cliente"/);
  assert.match(html, /<input[^>]*id="cliente"/);
});

test("Código usa seis IDs únicos e rótulo associado ao primeiro campo", () => {
  const html = renderToStaticMarkup(React.createElement(Input, {
    label: "Código", code: true, id: "recuperacao", required: true,
  }));
  const ids = [...html.matchAll(/<input[^>]*id="([^"]+)"/g)].map((match) => match[1]);
  const label = html.match(/<label[^>]*for="([^"]+)"/);
  assert.equal(ids.length, 6);
  assert.equal(new Set(ids).size, 6);
  assert.equal(label?.[1], ids[0]);
  assert.equal([...html.matchAll(/<input[^>]*\brequired=""/g)].length, 6);
});

test("Erros de campo possuem descrição acessível sem perder a ajuda existente", () => {
  const html = renderToStaticMarkup(React.createElement(Input, {
    id: "cliente", label: "Nome", error: true, errorMessage: "Informe o nome.",
    "aria-describedby": "ajuda",
  }));
  assert.match(html, /aria-invalid="true"/);
  assert.match(html, /aria-describedby="ajuda cliente-error"/);
  assert.match(html, /<span id="cliente-error"[^>]*>Informe o nome\.<\/span>/);
});

test("Botão de senha possui nome acessível", () => {
  const html = renderToStaticMarkup(React.createElement(Input, { label: "Senha", password: true }));
  assert.match(html, /aria-label="Mostrar senha"/);
  assert.match(html, /aria-pressed="false"/);
});

function createCepFixture() {
  const harness = createHookHarness();
  const requests = [];
  const errors = [];
  const { useBuscarCep } = loadSource("src/hooks/useBuscarCep.tsx", {
    react: harness.hooks,
    axios: { get: (url) => new Promise((resolve, reject) => requests.push({ url, resolve, reject })) },
    "@/api/domainException": {
      Erro: (message, error, setError) => { errors.push(message); setError(message); },
    },
  });
  return { render: () => harness.render(() => useBuscarCep()), requests, errors };
}

const flushPromises = () => new Promise((resolve) => setImmediate(resolve));
const cepResponse = (rua) => ({ data: { uf: "SP", logradouro: rua, bairro: "Centro", localidade: "São Paulo" } });

test("CEP mantém o endereço da consulta mais recente com respostas fora de ordem", async () => {
  const fixture = createCepFixture();
  fixture.render().handleCepChange({ target: { value: "01001000" } });
  fixture.render().handleCepChange({ target: { value: "01310930" } });
  fixture.requests[1].resolve(cepResponse("Endereço B"));
  await flushPromises();
  fixture.requests[0].resolve(cepResponse("Endereço A"));
  await flushPromises();
  const state = fixture.render();
  assert.equal(state.cep, "01310-930");
  assert.equal(state.endereco.rua, "Endereço B");
  assert.equal(state.loadingCep, false);
});

test("Consulta antiga não encerra o carregamento da consulta nova", async () => {
  const fixture = createCepFixture();
  fixture.render().handleCepChange({ target: { value: "01001000" } });
  fixture.render().handleCepChange({ target: { value: "01310930" } });
  fixture.requests[0].resolve(cepResponse("Endereço A"));
  await flushPromises();
  assert.equal(fixture.render().loadingCep, true);
  fixture.requests[1].resolve(cepResponse("Endereço B"));
  await flushPromises();
  assert.equal(fixture.render().loadingCep, false);
});

test("Limpar CEP invalida a consulta pendente", async () => {
  const fixture = createCepFixture();
  fixture.render().handleCepChange({ target: { value: "01001000" } });
  fixture.render().handleCepChange({ target: { value: "" } });
  fixture.requests[0].resolve(cepResponse("Endereço antigo"));
  await flushPromises();
  assert.equal(fixture.render().cep, "");
  assert.equal(fixture.render().endereco.rua, "");
  assert.equal(fixture.render().loadingCep, false);
});

test("CEP definido pelo preenchimento automático invalida consulta pendente", async () => {
  const fixture = createCepFixture();
  fixture.render().handleCepChange({ target: { value: "01001000" } });
  fixture.render().definirCep("01310930");
  fixture.render().handleEnderecoChange("rua", "Endereço da IA");
  fixture.requests[0].resolve(cepResponse("Endereço antigo"));
  await flushPromises();
  assert.equal(fixture.render().cep, "01310-930");
  assert.equal(fixture.render().endereco.rua, "Endereço da IA");
  assert.equal(fixture.render().loadingCep, false);
});

test("Erro de consulta antiga não aparece no CEP novo", async () => {
  const fixture = createCepFixture();
  fixture.render().handleCepChange({ target: { value: "01001000" } });
  fixture.render().handleCepChange({ target: { value: "01310930" } });
  fixture.requests[0].reject(new Error("Falha antiga"));
  await flushPromises();
  assert.equal(fixture.render().loadingCep, true);
  assert.equal(fixture.errors.length, 0);
  fixture.requests[1].resolve(cepResponse("Endereço B"));
  await flushPromises();
  assert.equal(fixture.render().erro, "");
});

function createReagendamentoFixture(search, selectedId = 1, appointments) {
  const harness = createHookHarness({ 1: search });
  const stub = ({ children }) => React.createElement("div", null, children);
  const lista = appointments ?? [
    { agendamentoID: 1, nomeCliente: "Cliente A", nomeServico: "Serviço A", dataAgendamento: "2030-12-09T09:00:00", equipe: { equipeID: 1 } },
    { agendamentoID: 2, nomeCliente: "Cliente B", nomeServico: "Serviço B", dataAgendamento: "2030-12-09T10:00:00", equipe: { equipeID: 1 } },
  ];
  const mocks = {
    react: harness.hooks,
    "next/image": stub,
    "@/hooks/useReagendamentos": { useReagendamentos: () => ({ reagendamentos: lista, carregando: false, confirmar: () => {} }) },
    "@/hooks/useEquipes": { useEquipes: () => ({ equipes: [], carregando: false }) },
    "@/context/notificacoesContext": { useNotificacoes: () => ({ limparPendentes: () => {} }) },
    "@/api/domainException": { DomainException: () => "Erro" },
    "@/api/funcionario": { obterUrlImagem: () => null },
    "@/api/equipe": { obterUrlImagemEquipe: () => null },
    "@/api/agendamento": { sugerir: () => Promise.resolve({ sugestoes: [] }) },
    "@/utils/toast": { toastSucesso: () => {}, toastErro: () => {} },
    "@/components/estado": { EstadoCarregando: stub, EstadoErro: stub },
  };
  for (const id of [
    "@/utils/main", "@/utils/icon", "@/components/input", "@/components/button",
    "@/components/select", "@/components/pesquisa", "@/components/cards/cardSugestao",
    "@/components/cards/cardReagendamento", "@/components/calendario",
  ]) mocks[id] = stub;
  const Component = loadSource("src/app/(dashboard)/reagendamento/reagendamentoContent.tsx", mocks).default;
  return () => renderToStaticMarkup(harness.render(() => Component({ idInicial: selectedId })));
}

test("Busca de reagendamento troca seleção oculta pelo primeiro resultado visível", () => {
  const html = createReagendamentoFixture("Cliente B")();
  assert.match(html, /<h1[^>]*>Serviço B<\/h1>/);
  assert.doesNotMatch(html, /<h1[^>]*>Serviço A<\/h1>/);
  assert.match(html, /Validar Reagendamento/);
});

test("Busca sem resultados remove o formulário de confirmação", () => {
  const html = createReagendamentoFixture("inexistente")();
  assert.match(html, /Nenhum reagendamento encontrado/);
  assert.doesNotMatch(html, /Validar Reagendamento/);
});

test("Sem filtro preserva a seleção explícita", () => {
  const html = createReagendamentoFixture("", 2)();
  assert.match(html, /<h1[^>]*>Serviço B<\/h1>/);
});

test("Lista vazia informa ausência de pendências", () => {
  const html = createReagendamentoFixture("", null, [])();
  assert.match(html, /Nenhum reagendamento pendente/);
  assert.doesNotMatch(html, /Validar Reagendamento/);
});

test("Menu identifica links e página atual para leitores de tela", () => {
  const Menubar = loadSource("src/components/menubar/index.tsx", {
    "next/link": (props) => React.createElement("a", props),
    "next/navigation": { usePathname: () => "/dashboard" },
    "@/context/visualizacaoContext": { useVisualizacao: () => ({ statusFiltro: "TODOS", buscaAberta: false }) },
  }).default;
  const html = renderToStaticMarkup(React.createElement(Menubar));
  const links = [...html.matchAll(/<a\b[^>]*>/g)].map((match) => match[0]);
  assert.equal(links.length, 4);
  for (const link of links) assert.match(link, /aria-label="[^"]+"/);
  assert.equal(links.filter((link) => /aria-current="page"/.test(link)).length, 1);
  assert.match(links.find((link) => /href="\/dashboard"/.test(link)), /aria-current="page"/);
});

test("Detalhe deixa o cartão consultar todos os agendamentos da equipe", () => {
  let cardProps;
  const stub = ({ children }) => React.createElement("div", null, children);
  const agendamento = { agendamentoID: 1, nomeServico: "Serviço", dataAgendamento: "2030-12-09T09:00:00", equipe: { equipeID: 1 } };
  const equipe = { equipeID: 1, nomeEquipe: "Equipe", enderecoAtual: "Endereço atual" };
  const Component = loadSource("src/app/(dashboard)/detalheAgendamento/[id]/page.tsx", {
    "next/navigation": { useParams: () => ({ id: "1" }) },
    "@/hooks/useAgendamento": { useAgendamento: () => ({ agendamento, carregando: false }) },
    "@/hooks/useEquipe": { useEquipe: () => ({ equipe, carregando: false }) },
    "@/utils/main": stub,
    "@/components/button": stub,
    "@/components/cards/cardMapa": stub,
    "@/components/cards/cardEquipe": (props) => { cardProps = props; return null; },
    "@/components/estado": { EstadoCarregando: stub, EstadoErro: stub },
  }).default;
  renderToStaticMarkup(React.createElement(Component));
  assert.equal(cardProps.equipe.equipeID, 1);
  assert.equal(cardProps.agendamentos, undefined);
});

test("Grade de equipes dimensiona também as linhas implícitas pelo conteúdo", () => {
  const css = readFileSync(path.join(root, "src/app/(dashboard)/equipe/equipe.module.css"), "utf8");
  assert.match(css, /grid-auto-rows:\s*max-content/);
});

test("CardEquipe mantém ações no cabeçalho e todo o conteúdo de equipes grandes", () => {
  const CardEquipe = loadSource("src/components/cards/cardEquipe/index.tsx", {
    "next/link": (props) => React.createElement("a", props),
    "@/utils/imagemEquipe": () => null,
    "@/utils/imagemFuncionario": () => null,
    "@/api/agendamento": {},
    "./card.module.css": { card: "cardEquipe", cabecalho: "cabecalho", titulo: "titulo", action: "action" },
  }).default;
  const equipe = {
    equipeID: 1,
    nomeEquipe: "Equipe de manutenção com nome longo",
    enderecoAtual: "Rua de teste, 123",
    funcionarios: Array.from({ length: 12 }, (_, index) => ({
      funcionarioID: index + 1,
      nome: `Funcionário ${index + 1}`,
      email: `funcionario${index + 1}@email.com`,
    })),
  };
  const html = renderToStaticMarkup(React.createElement(CardEquipe, { equipe, agendamentos: [] }));
  assert.match(html, /<div class="cabecalho"><h2 class="titulo">/);
  assert.match(html, /aria-label="Editar equipe Equipe de manutenção com nome longo"/);
  assert.match(html, /aria-label="Ver detalhes da equipe Equipe de manutenção com nome longo"/);
  assert.equal([...html.matchAll(/<h5>/g)].length, 12);
  assert.match(html, /funcionario12@email\.com/);
  assert.match(html, /Rua de teste, 123/);
  const empty = renderToStaticMarkup(React.createElement(CardEquipe, {
    equipe: { ...equipe, funcionarios: [] }, agendamentos: [],
  }));
  assert.match(empty, /Rua de teste, 123/);
  assert.doesNotMatch(empty, /<h5>/);
});

test("Local da equipe considera o atendimento iniciado mais recente", () => {
  const { obterLocalAtualEquipe } = loadSource("src/utils/localEquipe.ts");
  const { montarDataHoraLocal } = loadSource("src/utils/formatarData.ts");
  const hoje = new Date();
  const base = { logradouro: "Rua A", numero: "1", bairro: "Centro", statusAgendamento: { nomeStatus: "Pendente" } };
  const appointments = [
    { ...base, dataAgendamento: montarDataHoraLocal(hoje, "00:00") },
    { ...base, logradouro: "Rua B", dataAgendamento: montarDataHoraLocal(hoje, "00:01") },
    { ...base, logradouro: "Rua cancelada", dataAgendamento: montarDataHoraLocal(hoje, "00:02"), statusAgendamento: { nomeStatus: "Cancelado" } },
  ];
  const now = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 14);
  const NativeDate = Date;
  const FixedDate = class extends NativeDate {
    constructor(...args) { super(...(args.length ? args : [now])); }
  };
  const original = Date;
  try {
    globalThis.Date = FixedDate;
    const fixedModule = loadSource("src/utils/localEquipe.ts");
    assert.equal(fixedModule.obterLocalAtualEquipe({ enderecoAtual: "Sede" }, appointments), "Rua B, 1 - Centro");
  } finally {
    globalThis.Date = original;
  }
  assert.equal(obterLocalAtualEquipe({ enderecoAtual: "Sede" }, []), "Sede");
});

test("Local da equipe cai para o próximo atendimento quando não puxa local atual", () => {
  const { obterLocalAtualEquipe, obterProximoAgendamento, obterAgendamentoEmAtendimento } =
    loadSource("src/utils/localEquipe.ts");
  const base = { numero: "1", bairro: "Centro", statusAgendamento: { nomeStatus: "Pendente" } };
  const agendamentos = [
    { ...base, logradouro: "Rua Depois", dataAgendamento: "2099-01-03T10:00:00" },
    { ...base, logradouro: "Rua Proxima", dataAgendamento: "2099-01-02T10:00:00" },
    {
      ...base,
      logradouro: "Rua Cancelada",
      dataAgendamento: "2099-01-01T10:00:00",
      statusAgendamento: { nomeStatus: "Cancelado" },
    },
  ];

  assert.equal(obterAgendamentoEmAtendimento(agendamentos), null);
  assert.equal(obterProximoAgendamento(agendamentos)?.logradouro, "Rua Proxima");
  assert.equal(
    obterLocalAtualEquipe(
      { enderecoAtual: "Rua Salgado de Castro, 46 - Centro (Sede)" },
      agendamentos,
    ),
    "Rua Proxima, 1 - Centro",
  );
});

