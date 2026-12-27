// Dados salvos no navegador e barra de navegação (usado por todas as páginas)
const Mapao = (() => {
  const CHAVE = "mapao";
  const TIPOS = ["letivo", "feriado", "ferias", "greve"];
  const CATEGORIAS = { aviso: "• Aviso", prova: "! Prova ou trabalho", aniversario: "★ Aniversário", menor: "○ Pouca relevância", feriado: "◆ Feriado", outro: "◇ Outro" };
  const PAGINAS = [["horario", "Horários"], ["informacoes", "Informações"], ["grade", "Grade"], ["anotacoes", "Anotações"], ["datas-fixas", "Datas fixas"]];

  const anoValido = (a) => Number.isInteger(a) && a >= 1583 && a <= 9999;

  // Aceita só o formato esperado (vale para o navegador e para backups importados)
  function limpar(bruto) {
    if (!bruto || !Array.isArray(bruto.anos)) throw new Error("formato inválido");
    const notas = (lista) => (Array.isArray(lista) ? lista : [])
      .filter((n) => n && typeof n.texto === "string" && n.texto.trim())
      .map((n) => {
        const nota = { texto: n.texto, cat: Object.hasOwn(CATEGORIAS, n.cat) ? n.cat : "aviso" };
        // nome do tipo digitado pelo usuário em "Outro"
        if (nota.cat === "outro" && typeof n.rotulo === "string") nota.rotulo = n.rotulo;
        return nota;
      });
    const limpo = { versao: 1, anos: [...new Set(bruto.anos.filter(anoValido))].sort(), dias: {}, fixas: {} };
    for (const [data, d] of Object.entries(bruto.dias || {})) {
      if (!/^\d{4}-\d\d-\d\d$/.test(data) || !d) continue;
      limpo.dias[data] = { tipo: TIPOS.includes(d.tipo) ? d.tipo : "", notas: notas(d.notas) };
    }
    for (const [data, lista] of Object.entries(bruto.fixas || {})) {
      if (/^\d\d-\d\d$/.test(data)) limpo.fixas[data] = notas(lista);
    }
    return limpo;
  }

  let dados;
  try {
    const salvo = localStorage.getItem(CHAVE);
    dados = salvo ? limpar(JSON.parse(salvo)) : null;
  } catch { dados = null; }
  dados ||= { versao: 1, anos: [], dias: {}, fixas: {} };

  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(dados)); }
    catch { alert("Não foi possível salvar no navegador. Exporte um backup para não perder os dados."); }
  }

  // O ano aberto vai no endereço: index.html#2026
  const anoAtual = () => {
    const a = Number(location.hash.slice(1));
    return dados.anos.includes(a) ? a : null;
  };

  const pagina = document.body.dataset.pagina;
  const barra = document.getElementById("barra");
  // index.html fica na raiz; as demais páginas ficam em pages/
  const raiz = pagina === "mapao" ? "" : "../";
  barra.innerHTML = `
    <div class="menu">
      <button type="button" id="abrir-menu" aria-expanded="false" aria-controls="painel" aria-label="Menu de anos">
        <span></span><span></span><span></span>
      </button>
      <div id="painel" class="painel" hidden>
        <button type="button" id="criar" class="primario">+ Criar novo ano</button>
        <form id="form-ano" hidden>
          <input type="number" id="novo-ano" min="1583" max="9999" required aria-label="Ano">
          <button type="submit" class="primario">Criar</button>
        </form>
        <p>Meus anos</p>
        <ul id="lista-anos"></ul>
        <small id="sem-anos">Nenhum ano criado.</small>
        <div class="backup">
          <button type="button" id="importar">Importar backup</button>
          <button type="button" id="exportar">Exportar backup</button>
          <input type="file" id="arquivo" accept=".json,application/json" hidden>
        </div>
      </div>
    </div>
    <a class="marca" id="marca" href="${raiz}index.html"></a>
    <nav class="links" aria-label="Páginas"></nav>`;

  const $ = (id) => document.getElementById(id);

  function atualizarBarra() {
    const ano = anoAtual();
    const marca = $("marca");
    marca.textContent = `Mapão ${ano ?? "2KXX"}`;
    marca.href = `${raiz}index.html${ano ? "#" + ano : ""}`;

    barra.querySelector(".links").replaceChildren(...PAGINAS.map(([chave, nome]) => {
      const a = document.createElement("a");
      a.href = `${raiz}pages/${chave}.html${ano ? "#" + ano : ""}`;
      a.textContent = nome;
      if (chave === pagina) a.setAttribute("aria-current", "page");
      return a;
    }));

    $("sem-anos").hidden = dados.anos.length > 0;
    $("lista-anos").replaceChildren(...dados.anos.map((a) => {
      const li = document.createElement("li");
      const link = document.createElement("a");
      link.href = `${raiz}index.html#${a}`;
      link.textContent = `Mapão ${a}`;
      if (a === ano) link.setAttribute("aria-current", "true");
      link.addEventListener("click", () => abrirMenu(false));
      li.append(link);
      return li;
    }));
  }

  function abrirMenu(aberto) {
    $("painel").hidden = !aberto;
    $("form-ano").hidden = true;
    $("abrir-menu").setAttribute("aria-expanded", aberto);
  }

  $("abrir-menu").addEventListener("click", () => abrirMenu($("painel").hidden));
  document.addEventListener("click", (e) => { if (!e.target.closest(".menu")) abrirMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") abrirMenu(false); });

  $("criar").addEventListener("click", () => {
    $("form-ano").hidden = false;
    $("novo-ano").value = dados.anos.length ? Math.max(...dados.anos) + 1 : new Date().getFullYear();
    $("novo-ano").select();
  });

  $("primeiro-ano")?.addEventListener("click", (e) => {
    e.stopPropagation();
    abrirMenu(true);
    $("criar").click();
  });

  $("form-ano").addEventListener("submit", (e) => {
    e.preventDefault();
    const ano = Number($("novo-ano").value);
    if (!anoValido(ano)) return;
    if (!dados.anos.includes(ano)) {
      dados.anos = [...dados.anos, ano].sort();
      salvar();
    }
    abrirMenu(false);
    location.href = `${raiz}index.html#${ano}`;
    atualizarBarra();
  });

  $("exportar").addEventListener("click", () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 1)], { type: "application/json" }));
    link.download = "mapao-backup.json";
    link.click();
    URL.revokeObjectURL(link.href);
  });

  $("importar").addEventListener("click", () => $("arquivo").click());
  $("arquivo").addEventListener("change", async () => {
    const arquivo = $("arquivo").files[0];
    if (!arquivo) return;
    try {
      const novo = limpar(JSON.parse(await arquivo.text()));
      if (confirm("Substituir os dados atuais pelos do backup?")) {
        dados = novo;
        salvar();
        location.reload();
      }
    } catch { alert("Esse arquivo não é um backup válido do Mapão."); }
    $("arquivo").value = "";
  });

  addEventListener("hashchange", atualizarBarra);
  atualizarBarra();

  return { get dados() { return dados; }, salvar, anoAtual, atualizarBarra, CATEGORIAS };
})();
