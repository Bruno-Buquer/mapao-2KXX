// Calendário do Mapão
// Nome e campanha de cada mês (como na planilha)
const MESES = [
  ["Janeiro",   "Janeiro Branco: saúde mental"],
  ["Fevereiro", "Fevereiro Roxo e Laranja: doenças crônicas, como o Alzheimer"],
  ["Março",     "Março Lilás: câncer do colo do útero"],
  ["Abril",     "Abril Azul: autismo"],
  ["Maio",      "Maio Amarelo e Vermelho: acidentes de trânsito e prevenção à hepatite"],
  ["Junho",     "Junho Vermelho e Laranja: doação de sangue, anemia e leucemia"],
  ["Julho",     "Julho Amarelo e Verde: câncer de cabeça e pescoço, hepatites virais e câncer ósseo"],
  ["Agosto",    "Agosto Laranja e Dourado: esclerose múltipla e aleitamento materno"],
  ["Setembro",  "Setembro Amarelo: prevenção ao suicídio"],
  ["Outubro",   "Outubro Rosa: câncer de mama"],
  ["Novembro",  "Novembro Azul: câncer de próstata e diabetes"],
  ["Dezembro",  "Dezembro Vermelho e Laranja: câncer de pele e Aids"],
];

const ehBissexto = (ano) => (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;

const $ = (id) => document.getElementById(id);
const SIMBOLOS = { aviso: "•", prova: "!", aniversario: "★", menor: "○", feriado: "◆", outro: "◇" };
const NOMES_TIPO = { feriado: "Feriado", ferias: "Férias", greve: "Greve" };
const hoje = new Date();
let mes = hoje.getMonth();
let selecionado = null; // { data: "2026-03-09", dia: 9 }

const dois = (n) => String(n).padStart(2, "0");
const diasDoMes = (ano, m) => [31, ehBissexto(ano) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m];

// Junta o que é calculado (fim de semana, datas fixas) com o que foi salvo
function infoDia(ano, m, dia) {
  const data = `${ano}-${dois(m + 1)}-${dois(dia)}`;
  const salvo = Mapao.dados.dias[data] || { tipo: "", notas: [] };
  const fixas = Mapao.dados.fixas[data.slice(5)] || [];
  const semana = new Date(ano, m, dia).getDay();
  const automatico = fixas.some((n) => n.cat === "feriado") ? "feriado" : semana === 0 || semana === 6 ? "fim" : "letivo";
  return { data, salvo, fixas, tipo: salvo.tipo || automatico };
}

function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto) el.textContent = texto;
  return el;
}

function desenhar() {
  const ano = Mapao.anoAtual();
  $("inicio").hidden = ano !== null;
  $("mapao").hidden = ano === null;
  document.title = `Mapão ${ano ?? "2KXX"}`;

  if (ano === null) {
    const vazio = !Mapao.dados.anos.length;
    $("inicio-titulo").textContent = vazio ? "Bem-vindo ao Mapão" : "Escolha um ano";
    $("inicio-texto").textContent = vazio
      ? "Crie um ano para começar a sua agenda."
      : "Abra um Mapão pelo menu ☰ ou por um dos botões abaixo.";
    $("primeiro-ano").hidden = !vazio;
    $("cartoes").replaceChildren(...Mapao.dados.anos.map((a) => {
      const link = criar("a", "cartao-ano", `Mapão ${a}`);
      link.href = `#${a}`;
      return link;
    }));
    return;
  }

  const [nome, campanha] = MESES[mes];
  $("nome-mes").textContent = `${nome} ${ano}`;
  $("campanha").textContent = campanha;
  $("bissexto").textContent = ehBissexto(ano) ? "Ano bissexto" : "Não é bissexto";
  [...$("meses").children].forEach((b, i) => b.setAttribute("aria-pressed", i === mes));

  const primeiro = new Date(ano, mes, 1).getDay();
  const total = diasDoMes(ano, mes);
  const celulas = Math.ceil((primeiro + total) / 7) * 7;
  $("dias").style.setProperty("--semanas", celulas / 7);

  const itens = [];
  for (let i = 0; i < celulas; i++) {
    const dia = i - primeiro + 1;
    if (dia < 1 || dia > total) {
      itens.push(criar("div", "dia vazio"));
      continue;
    }
    const info = infoDia(ano, mes, dia);
    const botao = criar("button", `dia ${info.tipo}`);
    botao.type = "button";
    botao.dataset.data = info.data;
    if (ano === hoje.getFullYear() && mes === hoje.getMonth() && dia === hoje.getDate()) botao.classList.add("hoje");

    const topo = criar("span", "topo");
    topo.append(criar("span", "numero", String(dia)), criar("span", "rotulo", NOMES_TIPO[info.tipo]));
    botao.append(topo);

    const notas = criar("span", "notas");
    for (const n of [...info.salvo.notas, ...info.fixas]) {
      notas.append(criar("span", `nota ${n.cat}`, `${SIMBOLOS[n.cat]} ${n.rotulo ? n.rotulo + ": " : ""}${n.texto}`));
    }
    botao.append(notas);
    botao.addEventListener("click", () => abrirEditor(info.data, dia));
    itens.push(botao);
  }
  $("dias").replaceChildren(...itens);
}

/* ---------- Editor de um dia ---------- */

function abrirEditor(data, dia) {
  selecionado = { data, dia };
  $("texto").value = "";
  $("repetir").checked = false;
  $("categoria").value = "aviso";
  preencherEditor();
  $("editor").showModal();
}

const registro = () => (Mapao.dados.dias[selecionado.data] ||= { tipo: "", notas: [] });

function gravar() {
  const d = Mapao.dados.dias[selecionado.data];
  if (d && !d.tipo && !d.notas.length) delete Mapao.dados.dias[selecionado.data];
  Mapao.salvar();
  desenhar();
}

function preencherEditor() {
  const ano = Mapao.anoAtual();
  const info = infoDia(ano, mes, selecionado.dia);
  $("editor-titulo").textContent = new Date(ano, mes, selecionado.dia)
    .toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  $("tipo").value = info.salvo.tipo;

  const chaveFixa = selecionado.data.slice(5);
  const linhas = [];
  for (const [lista, repete] of [[info.salvo.notas, false], [info.fixas, true]]) {
    for (const nota of lista) {
      const li = criar("li");
      const campo = criar("textarea");
      campo.rows = 2;
      campo.value = nota.texto;
      campo.setAttribute("aria-label", "Texto da anotação");

      const remover = () => {
        lista.splice(lista.indexOf(nota), 1);
        if (repete && !lista.length) delete Mapao.dados.fixas[chaveFixa];
        gravar();
        preencherEditor();
      };
      campo.addEventListener("input", () => {
        if (!campo.value.trim()) return;
        nota.texto = campo.value.trim();
        gravar();
      });

      const apagar = criar("button", "discreto", "Apagar");
      apagar.type = "button";
      apagar.addEventListener("click", remover);

      const rodape = criar("div", "linha");
      rodape.append(criar("small", "", (nota.rotulo ? `◇ ${nota.rotulo}` : Mapao.CATEGORIAS[nota.cat]) + (repete ? " · todo ano" : "")), apagar);
      li.append(campo, rodape);
      linhas.push(li);
    }
  }
  $("lista-notas").replaceChildren(...linhas);
}

function adicionarNota() {
  const texto = $("texto").value.trim();
  if (!texto || !selecionado) return;
  const nota = { texto, cat: $("categoria").value };
  if ($("repetir").checked) (Mapao.dados.fixas[selecionado.data.slice(5)] ||= []).push(nota);
  else registro().notas.push(nota);
  $("texto").value = "";
  gravar();
}

for (const [valor, nome] of Object.entries(Mapao.CATEGORIAS)) {
  if (valor !== "feriado" && valor !== "outro") $("categoria").add(new Option(nome, valor));
}
$("categoria").addEventListener("change", () => { $("repetir").checked = $("categoria").value === "aniversario"; });
$("nova-nota").addEventListener("submit", (e) => { e.preventDefault(); adicionarNota(); preencherEditor(); });
$("tipo").addEventListener("change", () => { registro().tipo = $("tipo").value; gravar(); });
$("fechar").addEventListener("click", () => $("editor").close());
// Se algo foi digitado e não adicionado, salva ao fechar
$("editor").addEventListener("close", () => { adicionarNota(); selecionado = null; });

/* ---------- Navegação ---------- */

function mudarMes(passo) {
  mes = (mes + passo + 12) % 12;
  desenhar();
}

MESES.forEach(([nome], i) => {
  const botao = criar("button", "", nome.slice(0, 3));
  botao.type = "button";
  botao.setAttribute("aria-label", nome);
  botao.addEventListener("click", () => { mes = i; desenhar(); });
  $("meses").append(botao);
});
$("mes-anterior").addEventListener("click", () => mudarMes(-1));
$("mes-seguinte").addEventListener("click", () => mudarMes(1));

$("excluir-ano").addEventListener("click", () => {
  const ano = Mapao.anoAtual();
  if (!confirm(`Excluir o Mapão ${ano} e as anotações desse ano? (As anotações "todo ano" ficam.)`)) return;
  Mapao.dados.anos = Mapao.dados.anos.filter((a) => a !== ano);
  for (const data of Object.keys(Mapao.dados.dias)) {
    if (data.startsWith(`${ano}-`)) delete Mapao.dados.dias[data];
  }
  Mapao.salvar();
  location.hash = "";
});

addEventListener("hashchange", () => {
  if ($("editor").open) $("editor").close();
  desenhar();
  Mapao.atualizarBarra();
});
desenhar();
