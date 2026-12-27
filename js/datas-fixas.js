// Página "Datas fixas": datas que se repetem em todos os anos
const $ = (id) => document.getElementById(id);
const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
let editando = null; // { chave: "03-09", item } enquanto uma data é editada

const dois = (n) => String(n).padStart(2, "0");

function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto) el.textContent = texto;
  return el;
}

const nomeTipo = (item) => item.rotulo || Mapao.CATEGORIAS[item.cat].slice(2);

function remover(chave, item) {
  const lista = Mapao.dados.fixas[chave];
  lista.splice(lista.indexOf(item), 1);
  if (!lista.length) delete Mapao.dados.fixas[chave];
}

function desenhar() {
  const grupos = [];
  const chaves = Object.keys(Mapao.dados.fixas).sort();

  MESES.forEach((nomeMes, m) => {
    const linhas = [];
    for (const chave of chaves.filter((c) => Number(c.slice(0, 2)) === m + 1)) {
      for (const item of Mapao.dados.fixas[chave]) {
        const li = criar("li");
        const editar = criar("button", "discreto", "Editar");
        const excluir = criar("button", "discreto", "Excluir");
        editar.type = excluir.type = "button";
        editar.addEventListener("click", () => abrir({ chave, item }));
        excluir.addEventListener("click", () => {
          if (!confirm(`Excluir "${item.texto}" de todos os anos?`)) return;
          remover(chave, item);
          Mapao.salvar();
          desenhar();
        });
        li.append(
          criar("strong", "data", `${chave.slice(3)}/${chave.slice(0, 2)}`),
          criar("span", `tipo ${item.cat}`, nomeTipo(item)),
          criar("span", "descricao", item.texto),
          editar, excluir,
        );
        linhas.push(li);
      }
    }
    if (!linhas.length) return;
    const grupo = criar("section");
    const ul = criar("ul");
    ul.append(...linhas);
    grupo.append(criar("h2", "", nomeMes), ul);
    grupos.push(grupo);
  });

  $("lista-datas").replaceChildren(...grupos);
  $("vazio").hidden = grupos.length > 0;
}

/* ---------- Pop-up ---------- */

function ajustarDias() {
  const mes = Number($("mes").value);
  const total = new Date(2024, mes, 0).getDate(); // 2024 é bissexto: permite 29/02
  const atual = Math.min(Number($("dia").value) || 1, total);
  $("dia").replaceChildren(...Array.from({ length: total }, (_, i) => new Option(i + 1, i + 1)));
  $("dia").value = atual;
  avisar();
}

const avisar = () => { $("aviso-bissexto").hidden = !($("mes").value === "2" && $("dia").value === "29"); };

function ajustarTipo() {
  const outro = $("tipo-data").value === "outro";
  $("campo-rotulo").hidden = !outro;
  $("rotulo").required = outro;
}

function abrir(alvo = null) {
  editando = alvo;
  $("form-data").reset();
  $("pop-titulo").textContent = alvo ? "Editar data" : "Criar data";
  // datas vindas do calendário podem ter outras categorias (aviso, prova...)
  $("tipo-data").querySelector("[data-extra]")?.remove();
  if (alvo) {
    const { cat } = alvo.item;
    if (!["feriado", "aniversario", "outro"].includes(cat)) {
      const extra = new Option(nomeTipo(alvo.item), cat);
      extra.dataset.extra = "";
      $("tipo-data").add(extra);
    }
    $("tipo-data").value = cat;
    $("rotulo").value = alvo.item.rotulo || "";
    $("descricao").value = alvo.item.texto;
  }
  $("mes").value = alvo ? Number(alvo.chave.slice(0, 2)) : new Date().getMonth() + 1;
  ajustarDias();
  $("dia").value = alvo ? Number(alvo.chave.slice(3)) : 1;
  avisar();
  ajustarTipo();
  $("pop").showModal();
}

MESES.forEach((nome, i) => $("mes").add(new Option(nome, i + 1)));
$("mes").addEventListener("change", ajustarDias);
$("dia").addEventListener("change", avisar);
$("tipo-data").addEventListener("change", ajustarTipo);
$("criar-data").addEventListener("click", () => abrir());
$("fechar").addEventListener("click", () => $("pop").close());

$("form-data").addEventListener("submit", (e) => {
  e.preventDefault();
  const item = { texto: $("descricao").value.trim(), cat: $("tipo-data").value };
  if (item.cat === "outro") item.rotulo = $("rotulo").value.trim();
  if (!item.texto || (item.cat === "outro" && !item.rotulo)) {
    alert("Preencha a descrição e o tipo.");
    return;
  }
  const chave = `${dois($("mes").value)}-${dois($("dia").value)}`;
  if (editando) remover(editando.chave, editando.item);
  (Mapao.dados.fixas[chave] ||= []).push(item);
  Mapao.salvar();
  $("pop").close();
  desenhar();
});

desenhar();
